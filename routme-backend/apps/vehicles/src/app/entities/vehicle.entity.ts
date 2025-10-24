import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('vehicles')
export class Vehicle {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  brand!: string;

  @Column()
  model!: string;

  @Column()
  year!: number;

  @Column()
  color!: string;

  @Column()
  pricePerDay!: number;

  @Column({ type: 'date' })
  availableFromDate!: Date;

  @Column({ type: 'time' })
  availableFromTime!: string;

  @Column({ type: 'date' })
  availableUntilDate!: Date;

  @Column({ type: 'time' })
  availableUntilTime!: string;

  @Column()
  locationCity!: string;

  @Column()
  locationDistrict!: string;

  @Column()
  locationNeighborhood!: string;

  @Column()
  formattedAddress!: string;

  @Column()
  postalCode!: string;

  @Column('decimal', { precision: 9, scale: 6 })
  latitude!: number;

  @Column('decimal', { precision: 9, scale: 6 })
  longitude!: number;

  @Column()
  userId!: number;

  @Column({ type: 'text', array: true, default: [] })
  imageUrls!: string[]; // Çoklu araç fotoğrafları

  @Column({ unique: true })
  vehiclePlate!: string;

  @Column({ default: 0 })
  mileage!: number; // km bilgisi

  @Column({ type: 'enum', enum: ['diesel', 'gasoline', 'electric', 'hybrid'], nullable: true })
  fuelType?: 'diesel' | 'gasoline' | 'electric' | 'hybrid';

  @Column({ type: 'enum', enum: ['manual', 'automatic'], nullable: true })
  gearType?: 'manual' | 'automatic';

  @Column({ type: 'int', default: 5 })
  seatCount!: number;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ default: true })
  isPublished!: boolean; // Yayınlandı mı?

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @Column({ type: 'int', default: 0 })
  totalViews!: number;

  @Column({ type: 'int', default: 0 })
  totalBookings!: number;

  @Column({ type: 'int', default: 0 })
  totalVehicleEarnings!: number;
}