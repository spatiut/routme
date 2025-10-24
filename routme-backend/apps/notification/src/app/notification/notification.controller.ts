import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
  Request,
} from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { NotificationService } from './notification.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { QueryNotificationsDto } from './dto/query-notifications.dto';
import { JwtAuthGuard } from '../../libs/jwt/jwt-auth.guard';
import type { AuthenticatedRequest } from '../../libs/types/authenticated-request';

@Controller('notifications')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async create(@Body() createNotificationDto: CreateNotificationDto) {
    return await this.notificationService.create(createNotificationDto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  async findAll(@Query() query: QueryNotificationsDto, @Request() req: AuthenticatedRequest) {
    // Only allow users to see their own notifications by default
    const userId = req.user.sub;
    return await this.notificationService.findByUserId(userId, query);
  }

  @Get('user/:userId')
  @UseGuards(JwtAuthGuard)
  async findByUserId(
    @Param('userId') userId: string,
    @Query() query: QueryNotificationsDto,
    @Request() req: AuthenticatedRequest,
  ) {
    // Users can only access their own notifications
    const requestingUserId = req.user.sub;
    if (parseInt(userId, 10) !== requestingUserId) {
      throw new Error('Sadece kendi bildirimlerinizi görüntüleyebilirsiniz.');
    }
    return await this.notificationService.findByUserId(parseInt(userId, 10), query);
  }

  @Get('user/:userId/unread-count')
  @UseGuards(JwtAuthGuard)
  async getUnreadCount(@Param('userId') userId: string, @Request() req: AuthenticatedRequest) {
    const requestingUserId = req.user.sub;
    if (parseInt(userId, 10) !== requestingUserId) {
      throw new Error('Sadece kendi bildirimlerinizi görüntüleyebilirsiniz.');
    }
    const count = await this.notificationService.getUnreadCount(parseInt(userId, 10));
    return { unreadCount: count };
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async findOne(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const notification = await this.notificationService.findOne(id);
    // Verify the notification belongs to the requesting user
    if (notification.userId !== req.user.sub) {
      throw new Error('Bu bildirimi görüntüleme yetkiniz yok.');
    }
    return notification;
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async update(
    @Param('id') id: string,
    @Body() updateNotificationDto: UpdateNotificationDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const notification = await this.notificationService.findOne(id);
    if (notification.userId !== req.user.sub) {
      throw new Error('Bu bildirimi düzenleme yetkiniz yok.');
    }
    return await this.notificationService.update(id, updateNotificationDto);
  }

  @Patch(':id/read')
  @UseGuards(JwtAuthGuard)
  async markAsRead(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const notification = await this.notificationService.findOne(id);
    if (notification.userId !== req.user.sub) {
      throw new Error('Bu bildirimi işaretleme yetkiniz yok.');
    }
    return await this.notificationService.markAsRead(id);
  }

  @Patch('user/:userId/read-all')
  @UseGuards(JwtAuthGuard)
  async markAllAsRead(@Param('userId') userId: string, @Request() req: AuthenticatedRequest) {
    const requestingUserId = req.user.sub;
    if (parseInt(userId, 10) !== requestingUserId) {
      throw new Error('Sadece kendi bildirimlerinizi işaretleyebilirsiniz.');
    }
    await this.notificationService.markAllAsRead(parseInt(userId, 10));
    return { message: 'All notifications marked as read' };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  async remove(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const notification = await this.notificationService.findOne(id);
    if (notification.userId !== req.user.sub) {
      throw new Error('Bu bildirimi silme yetkiniz yok.');
    }
    await this.notificationService.remove(id);
  }

  // Microservice patterns for internal communication
  @MessagePattern('create-notification')
  async handleCreateNotification(@Payload() data: CreateNotificationDto) {
    return await this.notificationService.create(data);
  }

  @MessagePattern('notification:create')
  async handleNotificationCreate(@Payload() data: CreateNotificationDto) {
    return await this.notificationService.create(data);
  }

  @MessagePattern('test-connection')
  async handleTestConnection(@Payload() data: any) {
    return { 
      message: 'Notification service is connected!', 
      timestamp: new Date().toISOString(),
      receivedData: data 
    };
  }

  @MessagePattern('get-user-notifications')
  async handleGetUserNotifications(@Payload() data: { userId: string; query?: QueryNotificationsDto }) {
    return await this.notificationService.findByUserId(parseInt(data.userId, 10), data.query || {});
  }

  @MessagePattern('get-unread-count')
  async handleGetUnreadCount(@Payload() data: { userId: string }) {
    const count = await this.notificationService.getUnreadCount(parseInt(data.userId, 10));
    return { unreadCount: count };
  }

  @MessagePattern('mark-notification-read')
  async handleMarkAsRead(@Payload() data: { id: string }) {
    return await this.notificationService.markAsRead(data.id);
  }

  @MessagePattern('mark-all-notifications-read')
  async handleMarkAllAsRead(@Payload() data: { userId: string }) {
    await this.notificationService.markAllAsRead(parseInt(data.userId, 10));
    return { success: true };
  }

  @MessagePattern('send-notification')
  async handleSendNotification(@Payload() data: { notificationId: string }) {
    const notification = await this.notificationService.findOne(data.notificationId);
    await this.notificationService.sendNotification(notification);
    return { success: true };
  }

  // Booking-related notification patterns
  @MessagePattern('booking-request-notification')
  async handleBookingRequestNotification(@Payload() data: {
    userId: string;
    bookingId: string;
    driverName: string;
    vehicleInfo: string;
  }) {
    const notification = await this.notificationService.create({
      userId: parseInt(data.userId, 10),
      type: 'booking_request' as any,
      title: 'New Booking Request',
      body: `You have a new booking request from ${data.driverName} (${data.vehicleInfo})`,
      data: { bookingId: data.bookingId },
      priority: 'high' as any,
    });
    return notification;
  }

  @MessagePattern('booking-accepted-notification')
  async handleBookingAcceptedNotification(@Payload() data: {
    userId: string;
    bookingId: string;
    driverName: string;
    estimatedArrival: string;
  }) {
    const notification = await this.notificationService.create({
      userId: parseInt(data.userId, 10),
      type: 'booking_accepted' as any,
      title: 'Booking Accepted!',
      body: `${data.driverName} has accepted your booking. Estimated arrival: ${data.estimatedArrival}`,
      data: { bookingId: data.bookingId },
      priority: 'high' as any,
    });
    return notification;
  }

  @MessagePattern('driver-arrived-notification')
  async handleDriverArrivedNotification(@Payload() data: {
    userId: string;
    bookingId: string;
    driverName: string;
  }) {
    const notification = await this.notificationService.create({
      userId: parseInt(data.userId, 10),
      type: 'driver_arrived' as any,
      title: 'Driver Has Arrived',
      body: `${data.driverName} has arrived at your pickup location`,
      data: { bookingId: data.bookingId },
      priority: 'urgent' as any,
    });
    return notification;
  }

  @MessagePattern('ride-completed-notification')
  async handleRideCompletedNotification(@Payload() data: {
    userId: string;
    bookingId: string;
    amount: number;
    rating?: number;
  }) {
    const notification = await this.notificationService.create({
      userId: parseInt(data.userId, 10),
      type: 'ride_completed' as any,
      title: 'Ride Completed',
      body: `Your ride has been completed. Total amount: $${data.amount}`,
      data: { bookingId: data.bookingId, amount: data.amount },
      actionText: 'Rate Your Ride',
      actionUrl: `/booking/${data.bookingId}/rate`,
    });
    return notification;
  }

  @MessagePattern('payment-received-notification')
  async handlePaymentReceivedNotification(@Payload() data: {
    userId: string;
    bookingId: string;
    amount: number;
  }) {
    const notification = await this.notificationService.create({
      userId: parseInt(data.userId, 10),
      type: 'payment_received' as any,
      title: 'Payment Received',
      body: `Payment of $${data.amount} has been received for your ride`,
      data: { bookingId: data.bookingId, amount: data.amount },
    });
    return notification;
  }

  @MessagePattern('chat-message-notification')
  async handleChatMessageNotification(@Payload() data: {
    userId: string;
    senderId: string;
    senderName: string;
    message: string;
    chatId: string;
  }) {
    const notification = await this.notificationService.create({
      userId: parseInt(data.userId, 10),
      senderId: parseInt(data.senderId, 10),
      type: 'chat_message' as any,
      title: `New message from ${data.senderName}`,
      body: data.message,
      data: { chatId: data.chatId },
      actionText: 'View Message',
      actionUrl: `/chat/${data.chatId}`,
    });
    return notification;
  }

  @MessagePattern('review-received-notification')
  async handleReviewReceivedNotification(@Payload() data: {
    userId: string;
    reviewerName: string;
    rating: number;
    comment?: string;
  }) {
    const notification = await this.notificationService.create({
      userId: parseInt(data.userId, 10),
      type: 'review_received' as any,
      title: 'New Review Received',
      body: `${data.reviewerName} gave you a ${data.rating}-star review${data.comment ? `: "${data.comment}"` : ''}`,
      data: { rating: data.rating, comment: data.comment },
    });
    return notification;
  }

  @MessagePattern('vehicle-approved-notification')
  async handleVehicleApprovedNotification(@Payload() data: {
    userId: string;
    vehicleInfo: string;
  }) {
    const notification = await this.notificationService.create({
      userId: parseInt(data.userId, 10),
      type: 'vehicle_approved' as any,
      title: 'Vehicle Approved!',
      body: `Your vehicle (${data.vehicleInfo}) has been approved. You can now start accepting rides.`,
      data: { vehicleInfo: data.vehicleInfo },
      actionText: 'Start Driving',
      actionUrl: '/driver/dashboard',
    });
    return notification;
  }

  @MessagePattern('document-expiring-notification')
  async handleDocumentExpiringNotification(@Payload() data: {
    userId: string;
    documentType: string;
    expiryDate: string;
  }) {
    const notification = await this.notificationService.create({
      userId: parseInt(data.userId, 10),
      type: 'document_expiring' as any,
      title: 'Document Expiring Soon',
      body: `Your ${data.documentType} will expire on ${data.expiryDate}. Please update it to continue driving.`,
      data: { documentType: data.documentType, expiryDate: data.expiryDate },
      priority: 'high' as any,
      actionText: 'Update Document',
      actionUrl: '/driver/documents',
    });
    return notification;
  }
}
