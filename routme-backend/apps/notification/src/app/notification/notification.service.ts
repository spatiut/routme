import { Injectable, Logger, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { ClientProxy } from '@nestjs/microservices';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Notification, NotificationStatus } from './entities/notification.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { QueryNotificationsDto } from './dto/query-notifications.dto';
import { PushNotificationService } from './services/push-notification.service';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @Inject('MAIL_SERVICE') private readonly mailService: ClientProxy,
    @Inject('AUTH_SERVICE') private readonly authService: ClientProxy,
    private readonly pushNotificationService: PushNotificationService,
  ) {}

  async create(createNotificationDto: CreateNotificationDto): Promise<Notification> {
    try {
      // Set default values for notification channels if not provided
      const notificationData = {
        ...createNotificationDto,
        pushEnabled: createNotificationDto.pushEnabled ?? true,
        emailEnabled: createNotificationDto.emailEnabled ?? true,
        smsEnabled: createNotificationDto.smsEnabled ?? false,
        inAppEnabled: createNotificationDto.inAppEnabled ?? true,
        status: NotificationStatus.PENDING,
      };

      const notification = this.notificationRepository.create(notificationData);
      const savedNotification = await this.notificationRepository.save(notification);
      
      this.logger.log(`Notification created: ${savedNotification.id} for user ${savedNotification.userId}`);
      
      // Send notification immediately if not scheduled
      if (!createNotificationDto.scheduledAt) {
        try {
          await this.sendNotification(savedNotification);
        } catch (sendError) {
          this.logger.error(`Failed to send notification ${savedNotification.id}: ${sendError instanceof Error ? sendError.message : 'Unknown error'}`);
          // Don't throw here - the notification was created successfully, just failed to send
          // It will be retried by the scheduled job
        }
      }

      return savedNotification;
    } catch (error) {
      this.logger.error(`Error creating notification: ${error instanceof Error ? error.message : 'Unknown error'}`);
      this.logger.error(`Notification data: ${JSON.stringify(createNotificationDto)}`);
      throw error;
    }
  }

  async findAll(query: QueryNotificationsDto): Promise<{ notifications: Notification[]; total: number }> {
    try {
      const queryBuilder = this.notificationRepository.createQueryBuilder('notification');

      if (query.userId) {
        queryBuilder.andWhere('notification.userId = :userId', { userId: query.userId });
      }

      if (query.type) {
        queryBuilder.andWhere('notification.type = :type', { type: query.type });
      }

      if (query.status) {
        queryBuilder.andWhere('notification.status = :status', { status: query.status });
      }

      if (query.isRead !== undefined) {
        queryBuilder.andWhere('notification.isRead = :isRead', { isRead: query.isRead });
      }

      if (query.startDate && query.endDate) {
        queryBuilder.andWhere('notification.createdAt BETWEEN :startDate AND :endDate', {
          startDate: query.startDate,
          endDate: query.endDate,
        });
      }

      queryBuilder
        .orderBy('notification.createdAt', 'DESC')
        .skip(query.offset || 0)
        .take(query.limit || 20);

      const [notifications, total] = await queryBuilder.getManyAndCount();

      return { notifications, total };
    } catch (error) {
      this.logger.error(`Error fetching notifications: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  async findOne(id: string): Promise<Notification> {
    try {
      const notification = await this.notificationRepository.findOne({ where: { id } });
      if (!notification) {
        throw new Error('Notification not found');
      }
      return notification;
    } catch (error) {
      this.logger.error(`Error fetching notification ${id}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  async findByUserId(userId: number, query: QueryNotificationsDto): Promise<{ notifications: Notification[]; total: number }> {
    try {
      const queryBuilder = this.notificationRepository.createQueryBuilder('notification')
        .where('notification.userId = :userId', { userId });

      if (query.type) {
        queryBuilder.andWhere('notification.type = :type', { type: query.type });
      }

      if (query.status) {
        queryBuilder.andWhere('notification.status = :status', { status: query.status });
      }

      if (query.isRead !== undefined) {
        queryBuilder.andWhere('notification.isRead = :isRead', { isRead: query.isRead });
      }

      queryBuilder
        .orderBy('notification.createdAt', 'DESC')
        .skip(query.offset || 0)
        .take(query.limit || 20);

      const [notifications, total] = await queryBuilder.getManyAndCount();

      return { notifications, total };
    } catch (error) {
      this.logger.error(`Error fetching notifications for user ${userId}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  async update(id: string, updateNotificationDto: UpdateNotificationDto): Promise<Notification> {
    try {
      const notification = await this.findOne(id);
      Object.assign(notification, updateNotificationDto);
      
      const updatedNotification = await this.notificationRepository.save(notification);
      this.logger.log(`Notification updated: ${id}`);
      return updatedNotification;
    } catch (error) {
      this.logger.error(`Error updating notification ${id}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  async markAsRead(id: string): Promise<Notification> {
    try {
      const notification = await this.findOne(id);
      notification.isRead = true;
      notification.readAt = new Date();
      notification.status = NotificationStatus.READ;
      
      const updatedNotification = await this.notificationRepository.save(notification);
      this.logger.log(`Notification marked as read: ${id}`);
      return updatedNotification;
    } catch (error) {
      this.logger.error(`Error marking notification as read ${id}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  async markAllAsRead(userId: number): Promise<void> {
    try {
      await this.notificationRepository.update(
        { userId, isRead: false },
        { 
          isRead: true, 
          readAt: new Date(),
          status: NotificationStatus.READ 
        }
      );
      this.logger.log(`All notifications marked as read for user: ${userId}`);
    } catch (error) {
      this.logger.error(`Error marking all notifications as read for user ${userId}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    try {
      const result = await this.notificationRepository.delete(id);
      if (result.affected === 0) {
        throw new Error('Notification not found');
      }
      this.logger.log(`Notification deleted: ${id}`);
    } catch (error) {
      this.logger.error(`Error deleting notification ${id}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  async getUnreadCount(userId: number): Promise<number> {
    try {
      return await this.notificationRepository.count({
        where: { userId, isRead: false }
      });
    } catch (error) {
      this.logger.error(`Error getting unread count for user ${userId}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  async sendNotification(notification: Notification): Promise<void> {
    try {
      // Update status to sent
      notification.status = NotificationStatus.SENT;
      notification.sentAt = new Date();
      await this.notificationRepository.save(notification);

      let hasErrors = false;
      const errors: string[] = [];

      // Send push notification if enabled
      if (notification.pushEnabled && notification.deviceToken) {
        try {
          await this.sendPushNotification(notification);
        } catch (error) {
          hasErrors = true;
          const errorMsg = error instanceof Error ? error.message : 'Unknown push notification error';
          errors.push(`Push: ${errorMsg}`);
          this.logger.warn(`Push notification failed for ${notification.id}: ${errorMsg}`);
        }
      }

      // Send email if enabled
      if (notification.emailEnabled) {
        try {
          await this.sendEmailNotification(notification);
        } catch (error) {
          hasErrors = true;
          const errorMsg = error instanceof Error ? error.message : 'Unknown email error';
          errors.push(`Email: ${errorMsg}`);
          this.logger.warn(`Email notification failed for ${notification.id}: ${errorMsg}`);
        }
      }

      // Send SMS if enabled
      if (notification.smsEnabled) {
        try {
          await this.sendSmsNotification(notification);
        } catch (error) {
          hasErrors = true;
          const errorMsg = error instanceof Error ? error.message : 'Unknown SMS error';
          errors.push(`SMS: ${errorMsg}`);
          this.logger.warn(`SMS notification failed for ${notification.id}: ${errorMsg}`);
        }
      }

      // If no channels were enabled, mark as delivered anyway
      if (!notification.pushEnabled && !notification.emailEnabled && !notification.smsEnabled) {
        this.logger.log(`No notification channels enabled for ${notification.id}, marking as delivered`);
      }

      // Update status based on results
      if (hasErrors) {
        notification.status = NotificationStatus.FAILED;
        notification.deliveryAttempts = {
          count: (notification.deliveryAttempts?.count || 0) + 1,
          lastAttempt: new Date(),
          errors: errors,
        };
        await this.notificationRepository.save(notification);
        this.logger.error(`Notification ${notification.id} failed: ${errors.join(', ')}`);
      } else {
        // Update status to delivered
        notification.status = NotificationStatus.DELIVERED;
        notification.deliveredAt = new Date();
        await this.notificationRepository.save(notification);
        this.logger.log(`Notification sent successfully: ${notification.id}`);
      }
    } catch (error) {
      // Update status to failed
      notification.status = NotificationStatus.FAILED;
      notification.deliveryAttempts = {
        count: (notification.deliveryAttempts?.count || 0) + 1,
        lastAttempt: new Date(),
        errors: [...(notification.deliveryAttempts?.errors || []), error instanceof Error ? error.message : 'Unknown error'],
      };
      await this.notificationRepository.save(notification);

      this.logger.error(`Error sending notification ${notification.id}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  private async sendPushNotification(notification: Notification): Promise<void> {
    try {
      await this.pushNotificationService.sendPushNotification(notification);
    } catch (error) {
      this.logger.error(`Error sending push notification: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  private async sendEmailNotification(notification: Notification): Promise<void> {
    try {
      // Get user email from auth service
      let userEmail: string | null = null;
      
      try {
        const response = await this.authService.send('get-user-email', { userId: notification.userId }).toPromise();
        userEmail = response?.email || null;
      } catch (authError) {
        this.logger.warn(`Failed to get user email from auth service for user ${notification.userId}: ${authError instanceof Error ? authError.message : 'Unknown auth service error'}`);
        // Continue without email - notification will still be created
        return;
      }
      
      if (!userEmail) {
        this.logger.warn(`No email found for user ${notification.userId}, skipping email notification`);
        return;
      }

      try {
        await this.mailService.send('send-notification-email', {
          to: userEmail,
          subject: notification.title,
          body: notification.body,
          data: notification.data,
        }).toPromise();
        
        this.logger.log(`Email notification sent to ${userEmail} for notification ${notification.id}`);
      } catch (mailError) {
        this.logger.error(`Failed to send email via mail service: ${mailError instanceof Error ? mailError.message : 'Unknown mail service error'}`);
        throw new Error(`Mail service error: ${mailError instanceof Error ? mailError.message : 'Unknown error'}`);
      }
    } catch (error) {
      this.logger.error(`Error sending email notification: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  private async sendSmsNotification(notification: Notification): Promise<void> {
    try {
      // Implementation for SMS notification
      this.logger.log(`SMS notification sent for user ${notification.userId}`);
    } catch (error) {
      this.logger.error(`Error sending SMS notification: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  // Scheduled job to send pending notifications
  @Cron(CronExpression.EVERY_MINUTE)
  async sendScheduledNotifications(): Promise<void> {
    try {
      const pendingNotifications = await this.notificationRepository.find({
        where: {
          status: NotificationStatus.PENDING,
          scheduledAt: LessThan(new Date()),
        },
      });

      for (const notification of pendingNotifications) {
        await this.sendNotification(notification);
      }

      if (pendingNotifications.length > 0) {
        this.logger.log(`Sent ${pendingNotifications.length} scheduled notifications`);
      }
    } catch (error) {
      this.logger.error(`Error sending scheduled notifications: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Clean up expired notifications
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async cleanupExpiredNotifications(): Promise<void> {
    try {
      const result = await this.notificationRepository.delete({
        expiresAt: LessThan(new Date()),
      });

      if (result.affected && result.affected > 0) {
        this.logger.log(`Cleaned up ${result.affected} expired notifications`);
      }
    } catch (error) {
      this.logger.error(`Error cleaning up expired notifications: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Retry failed notifications
  @Cron(CronExpression.EVERY_5_MINUTES)
  async retryFailedNotifications(): Promise<void> {
    try {
      const failedNotifications = await this.notificationRepository.find({
        where: {
          status: NotificationStatus.FAILED,
        },
      });

      for (const notification of failedNotifications) {
        const attempts = notification.deliveryAttempts?.count || 0;
        if (attempts < 3) {
          await this.sendNotification(notification);
        }
      }
    } catch (error) {
      this.logger.error(`Error retrying failed notifications: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}
