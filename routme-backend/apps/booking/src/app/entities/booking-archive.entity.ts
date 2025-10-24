import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('booking_archive')
export class BookingArchive {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  originalBookingId!: string;

  @Column()
  vehicleId!: number;

  @Column({ type: 'date' })
  startDate!: string;

  @Column({ type: 'date' })
  endDate!: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  totalPrice!: number;

  @Column()
  bookingCode!: string;

  @Column()
  renterId!: number;

  @Column()
  renterFullName!: string;

  @Column()
  renterEmail!: string;

  @Column()
  renterPhoneNumber!: string;

  @Column()
  hostId!: number;

  @Column()
  hostFullName!: string;

  @Column()
  hostEmail!: string;

  @Column()
  hostPhoneNumber!: string;

  @Column({ nullable: true })
  pickupLocation?: string;

  @Column({ nullable: true })
  dropoffLocation?: string;

  @Column({ nullable: true })
  notes?: string;

  @Column({ nullable: true })
  insurancePolicyId?: string;

  @Column({ nullable: true })
  insuranceProvider?: string;

  @Column({ default: false })
  isInsured!: boolean;

  @Column({ nullable: true })
  insuranceNote?: string;

  @Column({ type: 'int', nullable: true })
  delayInHours?: number;

  @Column({ type: 'int', nullable: true })
  rating?: number;

  @Column({ default: false })
  reviewGiven!: boolean;

  @Column()
  status!: 'pending' | 'approved' | 'cancelled' | 'rejected';

  @CreateDateColumn()
  archivedAt!: Date;

  @Column({ default: false })
  isReturnedByHost!: boolean;
  
  @Column({ default: false })
  isReturnedByRenter!: boolean;

  @Column({ default: false })
  isPickedUpByHost!: boolean;

  @Column({ default: false })
  isPickedUpByRenter!: boolean;
  
  @Column({ default: false })
  isReviewed!: boolean;
}