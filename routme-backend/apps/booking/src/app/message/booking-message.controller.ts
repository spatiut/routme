import { BadRequestException, Controller, InternalServerErrorException } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LoggerService } from '../../libs/logger/logger.service';

import { Booking } from '../entities/booking.entity';
import { LessThanOrEqual, MoreThanOrEqual } from 'typeorm';

@Controller()
export class BookingMessageController {
  constructor(
    @InjectRepository(Booking)
    private readonly bookingRepo: Repository<Booking>,
    private readonly logger: LoggerService,
  ) {}

  /**
   * Kullanıcının bu booking'e ait olup olmadığını kontrol eder.
   * Renter veya Host ise true döner.
   */
  @MessagePattern('booking:check-ownership')
  async checkOwnership(
    @Payload() data: { bookingId: string; userId: number },
  ): Promise<boolean> {
    this.logger.log(`🔍 checkOwnership CALLED | bookingId=${data.bookingId}, userId=${data.userId} (${typeof data.userId})`);
  
    const booking = await this.bookingRepo.findOne({
      where: { id: data.bookingId },
      select: ['hostId', 'renterId'],
    });
  
    if (!booking) {
      this.logger.warn(`❌ Booking bulunamadı | bookingId=${data.bookingId}`);
      return false;
    }
  
    this.logger.log(`🔍 Booking found | hostId=${booking.hostId} (${typeof booking.hostId}), renterId=${booking.renterId} (${typeof booking.renterId})`);
    
    const isHost = booking.hostId === data.userId;
    const isRenter = booking.renterId === data.userId;
    const isOwner = isHost || isRenter;
  
    this.logger.log(`🔍 Access check results | isHost=${isHost}, isRenter=${isRenter}, isOwner=${isOwner}`);
  
    if (!isOwner) {
      this.logger.warn(`⛔ User yetkisiz | bookingId=${data.bookingId}, userId=${data.userId}, hostId=${booking.hostId}, renterId=${booking.renterId}`);
    } else {
      this.logger.log(`✅ User yetkili | bookingId=${data.bookingId}, userId=${data.userId} (${isHost ? 'host' : 'renter'})`);
    }
  
    return isOwner;
  }

  /**
   * Booking'e ait minimum bilgiler: hostId ve renterId
   * Chat servisi için kullanılır.
   */
  @MessagePattern('booking:get-brief')
  async getBookingBrief(
    @Payload() data: { bookingId: string },
  ): Promise<{ hostId: number; renterId: number } | null> {
    if (!data.bookingId) {
      throw new RpcException(new BadRequestException('bookingId zorunludur.'));
    }
  
    const booking = await this.bookingRepo.findOne({
      where: { id: data.bookingId },
      select: ['hostId', 'renterId'],
    });
  
    if (!booking) return null;
  
    return {
      hostId: booking.hostId,
      renterId: booking.renterId,
    };
  }

  @MessagePattern('booking:get-active-bookings')
  async getActiveBookings(@Payload() userId: number) {
    this.logger.log(`📥 Aktif rezervasyonlar alınıyor | userId=${userId}`);
  
    if (!userId || typeof userId !== 'number') {
      this.logger.warn('⛔ Geçersiz userId TCP payload');
      throw new RpcException(new BadRequestException('Geçersiz kullanıcı ID'));
    }
  
    try {
      const bookings = await this.bookingRepo.find({
        where: [
          {
            renterId: userId,
            isReturnedByHost: false,
            isReturnedByRenter: false,
          },
          {
            hostId: userId,
            isReturnedByHost: false,
            isReturnedByRenter: false,
          },
        ],
        select: [
          'id',
          'vehicleId',
          'startDate',
          'endDate',
          'hostId',
          'renterId',
          'hostFullName',
          'renterFullName',
          'hostProfilePhotoUrl',
          'renterProfilePhotoUrl',
        ],
        order: {
          startDate: 'ASC',
        },
      });
  
      this.logger.log(`✅ ${bookings.length} aktif rezervasyon bulundu`);
      return bookings;
    } catch (err) {
      this.logger.error('❌ Aktif rezervasyonlar alınamadı:', err as string);
      throw new RpcException(new InternalServerErrorException('Rezervasyonlar alınamadı'));
    }
  }

  /**
   * Check if a vehicle is available for the given date range
   * Returns conflicting bookings if any exist
   */
  @MessagePattern('booking:check-availability')
  async checkVehicleAvailability(
    @Payload() data: { vehicleId: number; startDate: string; endDate: string }
  ) {
    this.logger.log(`🔍 Checking availability | vehicleId=${data.vehicleId}, startDate=${data.startDate}, endDate=${data.endDate}`);
  
    try {
      // Find conflicting bookings (both pending and approved)
      const conflictingBookings = await this.bookingRepo.find({
        where: [
          {
            vehicleId: data.vehicleId,
            startDate: LessThanOrEqual(data.endDate),
            endDate: MoreThanOrEqual(data.startDate),
            status: 'pending',
          },
          {
            vehicleId: data.vehicleId,
            startDate: LessThanOrEqual(data.endDate),
            endDate: MoreThanOrEqual(data.startDate),
            status: 'approved',
          }
        ],
        select: ['id', 'startDate', 'endDate', 'status'],
      });

      this.logger.log(`🔍 Found ${conflictingBookings.length} conflicting bookings for vehicle ${data.vehicleId}: ${JSON.stringify(conflictingBookings.map(b => ({
        id: b.id,
        startDate: b.startDate,
        endDate: b.endDate,
        status: b.status
      })))}`);
      
      return conflictingBookings;
    } catch (error) {
      this.logger.error(`❌ Availability check failed:`, error instanceof Error ? error.message : String(error));
      throw new RpcException(new InternalServerErrorException('Availability check failed'));
    }
  }
}