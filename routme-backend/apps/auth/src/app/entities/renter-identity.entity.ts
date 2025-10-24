import { Entity, PrimaryGeneratedColumn, OneToOne, JoinColumn, Column } from 'typeorm';
import { RenterProfile } from './renter.entity';
import { Exclude } from 'class-transformer';

@Entity()
export class RenterIdentity {
  @PrimaryGeneratedColumn()
  id!: number;

  @OneToOne(() => RenterProfile, { onDelete: 'CASCADE' })
  @JoinColumn()
  renterProfile!: RenterProfile;

  @Column({ nullable: true, select: false })
  @Exclude()
  nationalIdentityNumber!: string;

  @Column({ nullable: true })
  driverLicenseFrontImageUrl!: string;

  @Column({ nullable: true })
  driverLicenseBackImageUrl!: string;

  @Column({ nullable: true, select: false })
  @Exclude()
  driverLicenseNumber!: string;

  @Column({ type: 'date', nullable: true, select: false })
  @Exclude()
  driverLicenseIssueDate!: Date;
}