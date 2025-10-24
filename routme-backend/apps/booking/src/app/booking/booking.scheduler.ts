import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In } from 'typeorm';
import { Booking } from '../entities/booking.entity';
import { BookingService } from './booking.service';
import { LoggerService } from '../../libs/logger/logger.service';

@Injectable()
export class BookingFlagScheduler {
  constructor(
    @InjectRepository(Booking)
    private readonly bookingRepo: Repository<Booking>,
    private readonly bookingService: BookingService,
    private readonly logger: LoggerService,
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  async autoFlagOverdueBookings() {
    this.logger.log('🕐 Starting auto-flag overdue bookings job');
    
    try {
      const now = new Date();
      
      // Calculate date range for relevant bookings (past 2 weeks to future 1 day)
      const startRange = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000); // 2 weeks ago
      const endRange = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 1 day from now
      
      // Only fetch relevant bookings that might need updates
      const relevantBookings = await this.bookingRepo.find({
        where: {
          status: In(['approved', 'pending']), // Only active bookings
          startDate: Between(
            startRange.toISOString().split('T')[0],
            endRange.toISOString().split('T')[0]
          ),
        },
        select: [
          'id', 'startDate', 'endDate', 'startTime', 'endTime', 'status',
          'isPickedUpByHost', 'isPickedUpByRenter', 
          'isReturnedByHost', 'isReturnedByRenter'
        ]
      });

      this.logger.log(`📊 Processing ${relevantBookings.length} relevant bookings`);

      let totalUpdated = 0;
      let totalCompleted = 0;
      const updates: Booking[] = [];

      for (const booking of relevantBookings) {
        let updated = false;

        try {
          const pickupDateTime = new Date(`${booking.startDate}T${booking.startTime}`);
          const returnDateTime = new Date(`${booking.endDate}T${booking.endTime}`);
          
          // Grace period: 12 hours after scheduled time
          const pickupGracePeriod = pickupDateTime.getTime() + 12 * 60 * 60 * 1000;
          const returnGracePeriod = returnDateTime.getTime() + 12 * 60 * 60 * 1000;

          // Only auto-flag for approved bookings that are overdue
          if (booking.status === 'approved') {
            // Auto-flag pickup as completed if overdue
            if (!booking.isPickedUpByHost && now.getTime() > pickupGracePeriod) {
              booking.isPickedUpByHost = true;
              updated = true;
              this.logger.log(`🚗 Auto-flagged pickup by host for booking ${booking.id} (${new Date(pickupGracePeriod).toISOString()})`);
            }
            
            if (!booking.isPickedUpByRenter && now.getTime() > pickupGracePeriod) {
              booking.isPickedUpByRenter = true;
              updated = true;
              this.logger.log(`🔑 Auto-flagged pickup by renter for booking ${booking.id} (${new Date(pickupGracePeriod).toISOString()})`);
            }

            // Auto-flag return as completed if overdue
            if (!booking.isReturnedByHost && now.getTime() > returnGracePeriod) {
              booking.isReturnedByHost = true;
              updated = true;
              this.logger.log(`🏠 Auto-flagged return by host for booking ${booking.id} (${new Date(returnGracePeriod).toISOString()})`);
            }
            
            if (!booking.isReturnedByRenter && now.getTime() > returnGracePeriod) {
              booking.isReturnedByRenter = true;
              updated = true;
              this.logger.log(`📦 Auto-flagged return by renter for booking ${booking.id} (${new Date(returnGracePeriod).toISOString()})`);
            }
          }

          if (updated) {
            updates.push(booking);
            totalUpdated++;
          }

          // Check if booking should be completed
          if (booking.isReturnedByHost && booking.isReturnedByRenter) {
            await this.bookingService.completeBooking(booking.id);
            totalCompleted++;
            this.logger.log(`✅ Completed booking ${booking.id}`);
          }
          
        } catch (bookingError) {
          this.logger.error(`❌ Error processing booking ${booking.id}: ${bookingError instanceof Error ? bookingError.message : String(bookingError)}`);
          continue; // Continue with next booking
        }
      }

      // Batch update all modified bookings
      if (updates.length > 0) {
        await this.bookingRepo.save(updates);
        this.logger.log(`💾 Batch updated ${updates.length} bookings`);
      }

      this.logger.log(`✅ Auto-flag job completed: ${totalUpdated} updated, ${totalCompleted} completed`);
      
    } catch (error) {
      this.logger.error(`❌ Auto-flag job failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_9AM)
  async sendBookingReminders() {
    this.logger.log('📅 Starting booking reminder job');
    
    try {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowDate = tomorrow.toISOString().split('T')[0]; // YYYY-MM-DD format
      
      const upcomingBookings = await this.bookingRepo.find({
        where: {
          startDate: tomorrowDate,
          status: 'approved',
        },
        select: ['id', 'startDate', 'startTime', 'hostId', 'renterId', 'hostFullName', 'renterFullName']
      });
      
      this.logger.log(`📱 Found ${upcomingBookings.length} bookings starting tomorrow`);
      
      let sentCount = 0;
      for (const booking of upcomingBookings) {
        try {
          await this.bookingService.sendBookingReminderNotification(booking);
          sentCount++;
          this.logger.log(`✅ Reminder sent for booking ${booking.id}`);
        } catch (error) {
          this.logger.error(`❌ Failed to send reminder for booking ${booking.id}: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
      
      this.logger.log(`📅 Booking reminder job completed: ${sentCount}/${upcomingBookings.length} sent`);
      
    } catch (error) {
      this.logger.error(`❌ Booking reminder job failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async sendPickupAndDropoffReminders() {
    this.logger.log('📅 Starting pickup/dropoff reminder job');
    
    try {
      const now = new Date();
      
      // Get bookings that might need reminders (today and tomorrow)
      const today = now.toISOString().split('T')[0];
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      
      const activeBookings = await this.bookingRepo.find({
        where: {
          status: 'approved',
          startDate: In([today, tomorrow]),
        },
        select: [
          'id', 'startDate', 'endDate', 'startTime', 'endTime',
          'hostId', 'renterId', 'hostFullName', 'renterFullName'
        ]
      });
      
      this.logger.log(`📊 Checking ${activeBookings.length} active bookings for reminders`);
      
      let pickupReminders = 0;
      let dropoffReminders = 0;
      
      for (const booking of activeBookings) {
        try {
          const pickupTime = new Date(`${booking.startDate}T${booking.startTime}`);
          const dropoffTime = new Date(`${booking.endDate}T${booking.endTime}`);
          
          // Check if pickup time is approximately 1 hour away (within 30-90 minutes window)
          const timeUntilPickup = pickupTime.getTime() - now.getTime();
          if (timeUntilPickup > 30 * 60 * 1000 && timeUntilPickup <= 90 * 60 * 1000) {
            await this.bookingService.sendPickupReminderNotification(booking);
            pickupReminders++;
            this.logger.log(`✅ Pickup reminder sent for booking ${booking.id} (in ${Math.round(timeUntilPickup / 60000)} minutes)`);
          }
          
          // Check if dropoff time is approximately 1 hour away (within 30-90 minutes window)
          const timeUntilDropoff = dropoffTime.getTime() - now.getTime();
          if (timeUntilDropoff > 30 * 60 * 1000 && timeUntilDropoff <= 90 * 60 * 1000) {
            await this.bookingService.sendDropoffReminderNotification(booking);
            dropoffReminders++;
            this.logger.log(`✅ Dropoff reminder sent for booking ${booking.id} (in ${Math.round(timeUntilDropoff / 60000)} minutes)`);
          }
          
        } catch (error) {
          this.logger.error(`❌ Failed to send pickup/dropoff reminder for booking ${booking.id}: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
      
      this.logger.log(`📅 Pickup/dropoff reminder job completed: ${pickupReminders} pickup, ${dropoffReminders} dropoff reminders sent`);
      
    } catch (error) {
      this.logger.error(`❌ Pickup/dropoff reminder job failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Emergency cleanup job - runs daily to handle any edge cases
   * Processes bookings that might have been missed by hourly jobs
   */
  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async emergencyCleanupJob() {
    this.logger.log('🧹 Starting emergency cleanup job');
    
    try {
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      
      // Find bookings that should have been completed but weren't
      const stuckBookings = await this.bookingRepo.find({
        where: {
          status: 'approved',
          endDate: oneDayAgo.toISOString().split('T')[0], // Ended yesterday
        },
        select: [
          'id', 'endDate', 'endTime', 
          'isReturnedByHost', 'isReturnedByRenter'
        ]
      });
      
      this.logger.log(`🔍 Found ${stuckBookings.length} potentially stuck bookings`);
      
      let cleanedUp = 0;
      for (const booking of stuckBookings) {
        try {
          const endDateTime = new Date(`${booking.endDate}T${booking.endTime}`);
          
          // If booking ended more than 24 hours ago, force completion
          if (now.getTime() > endDateTime.getTime() + 24 * 60 * 60 * 1000) {
            booking.isReturnedByHost = true;
            booking.isReturnedByRenter = true;
            
            await this.bookingRepo.save(booking);
            await this.bookingService.completeBooking(booking.id);
            
            cleanedUp++;
            this.logger.log(`🧹 Emergency cleanup completed for booking ${booking.id}`);
          }
        } catch (error) {
          this.logger.error(`❌ Emergency cleanup failed for booking ${booking.id}: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
      
      this.logger.log(`✅ Emergency cleanup job completed: ${cleanedUp} bookings cleaned up`);
      
    } catch (error) {
      this.logger.error(`❌ Emergency cleanup job failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}