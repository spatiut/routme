import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum NotificationType {
  BOOKING_REQUEST = 'booking_request',
  BOOKING_ACCEPTED = 'booking_accepted',
  BOOKING_REJECTED = 'booking_rejected',
  BOOKING_CANCELLED = 'booking_cancelled',
  BOOKING_COMPLETED = 'booking_completed',
  PAYMENT_RECEIVED = 'payment_received',
  PAYMENT_FAILED = 'payment_failed',
  RIDE_STARTED = 'ride_started',
  RIDE_COMPLETED = 'ride_completed',
  DRIVER_ARRIVED = 'driver_arrived',
  DRIVER_LOCATION_UPDATE = 'driver_location_update',
  CHAT_MESSAGE = 'chat_message',
  REVIEW_RECEIVED = 'review_received',
  PROMOTIONAL = 'promotional',
  SYSTEM_UPDATE = 'system_update',
  VEHICLE_APPROVED = 'vehicle_approved',
  VEHICLE_REJECTED = 'vehicle_rejected',
  DOCUMENT_EXPIRING = 'document_expiring',
  SAFETY_ALERT = 'safety_alert',
  IDENTITY_APPROVED = 'identity_approved',
  IDENTITY_REJECTED = 'identity_rejected',
  DRIVER_LICENSE_APPROVED = 'driver_license_approved',
  DRIVER_LICENSE_REJECTED = 'driver_license_rejected',
}

export enum NotificationPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent',
}

export enum NotificationStatus {
  PENDING = 'pending',
  SENT = 'sent',
  DELIVERED = 'delivered',
  READ = 'read',
  FAILED = 'failed',
}

@Entity('notifications')
@Index(['userId', 'status'])
@Index(['userId', 'createdAt'])
@Index(['type', 'status'])
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'int' })
  @Index()
  userId!: number;

  @Column({ type: 'int', nullable: true })
  @Index()
  senderId?: number;

  @Column({
    type: 'enum',
    enum: NotificationType,
  })
  @Index()
  type!: NotificationType;

  @Column({
    type: 'enum',
    enum: NotificationPriority,
    default: NotificationPriority.MEDIUM,
  })
  priority!: NotificationPriority;

  @Column({
    type: 'enum',
    enum: NotificationStatus,
    default: NotificationStatus.PENDING,
  })
  @Index()
  status!: NotificationStatus;

  @Column({ type: 'varchar', length: 255 })
  title!: string;

  @Column({ type: 'text' })
  body!: string;

  @Column({ type: 'jsonb', nullable: true })
  data?: Record<string, any>;

  @Column({ type: 'varchar', length: 255, nullable: true })
  imageUrl?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  actionUrl?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  actionText?: string;

  @Column({ type: 'boolean', default: false })
  isRead!: boolean;

  @Column({ type: 'timestamp', nullable: true })
  readAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  sentAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  deliveredAt?: Date;

  @Column({ type: 'jsonb', nullable: true })
  deliveryAttempts?: {
    count: number;
    lastAttempt: Date;
    errors: string[];
  };

  @Column({ type: 'varchar', length: 255, nullable: true })
  deviceToken?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  platform?: 'ios' | 'android' | 'web';

  @Column({ type: 'boolean', default: true })
  pushEnabled!: boolean;

  @Column({ type: 'boolean', default: true })
  emailEnabled!: boolean;

  @Column({ type: 'boolean', default: true })
  smsEnabled!: boolean;

  @Column({ type: 'boolean', default: true })
  inAppEnabled!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @Column({ type: 'timestamp', nullable: true })
  scheduledAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  expiresAt?: Date;
} 