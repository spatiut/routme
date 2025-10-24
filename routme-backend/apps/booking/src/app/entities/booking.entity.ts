import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  userId!: number;

  @Column()
  vehicleId!: number;

  @Column({ type: 'date' })
  startDate!: string;

  @Column({ type: 'date' })
  endDate!: string;

  @Column({ type: 'time' })
  startTime!: string;

  @Column({ type: 'time' })
  endTime!: string;

  @Column({ default: false })
  isPaid!: boolean;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  totalPrice!: number;

  @Column({ type: 'timestamp', nullable: true })
  paymentDate!: Date;

  @Column({
    type: 'enum',
    enum: ['pending', 'approved', 'cancelled', 'rejected'],
    default: 'pending',
  })
  status!: 'pending' | 'approved' | 'cancelled' | 'rejected';

  @Column({ nullable: true, type: 'text' })
  cancelReason?: string;

  @Column()
  renterId!: number;

  @Column()
  renterEmail!: string;

  @Column()
  renterFullName!: string;

  @Column()
  renterPhoneNumber!: string;

  @Column({ nullable: true })
  renterProfilePhotoUrl?: string;

  @Column()
  hostId!: number;

  @Column()
  hostEmail!: string;

  @Column()
  hostFullName!: string;

  @Column()
  hostPhoneNumber!: string;

  @Column({ nullable: true })
  hostProfilePhotoUrl?: string;

  @Column({ unique: true })
  bookingCode!: string;

  @Column({ nullable: true })
  notes?: string;

  @Column({ nullable: true })
  createdByAdminId?: number;

  @Column({ nullable: true })
  pickupLocation?: string;

  @Column({ nullable: true })
  dropoffLocation?: string;

  @Column({ default: false })
  wasLateReturn!: boolean;

  @Column({ type: 'int', nullable: true })
  delayInHours?: number;

  @Column({ type: 'int', nullable: true })
  rating?: number;

  @Column({ default: false })
  reviewGiven!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @Column({ nullable: true })
  insurancePolicyId?: string;

  @Column({ default: false })
  isInsured!: boolean;

  @Column({ nullable: true })
  insuranceProvider?: string;

  @Column({ type: 'text', nullable: true })
  insuranceNote?: string;
  
  @Column({ default: false })
  isPickedUpByHost!: boolean;
  
  @Column({ default: false })
  isPickedUpByRenter!: boolean;
  
  @Column({ default: false })
  isReturnedByHost!: boolean;
  
  @Column({ default: false })
  isReturnedByRenter!: boolean;

  @Column({ default: false })
  isAcceptedByHost!: boolean;

  @Column({ type: 'text', nullable: true })
  hostRejectReason?: string;
}