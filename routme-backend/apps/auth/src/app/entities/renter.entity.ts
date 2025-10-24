import { Entity, PrimaryColumn, OneToOne, JoinColumn, Column } from 'typeorm';
import { User } from './user.entity';
import { Exclude } from 'class-transformer';
import { LicenseStatus } from '../../lib/enum/licence-status.enum';
import { EncryptedField } from '../../lib/encryption/encrypted-field.decorator';
@Entity()
export class RenterProfile {
  @PrimaryColumn()
  id!: number;

  @OneToOne(() => User)
  @JoinColumn({ name: 'id' })
  user!: User;

  @Column({ nullable: true })
  profilePhotoUrl!: string;

  @Column({ nullable: true })
  profilePhotoId!: string;
  @EncryptedField()
  @Column({ nullable: true, type: 'text' })
  @Exclude()
  driverLicenseNumber!: string;

  @Column({ nullable: true })
  driverLicenseFrontImageUrl!: string;

  @Column({ nullable: true })
  driverLicenseBackImageUrl!: string;

  @Column({ nullable: true })
  driverLicenseFrontId!: string;

  @Column({ nullable: true })
  driverLicenseBackId!: string;

  @Column({ type: 'boolean', default: false })
  isDriverLicenseVerified!: boolean;

  @EncryptedField()
  @Column({ nullable: true, type: 'text' })
  @Exclude()
  nationalIdentityNumber!: string;

  @EncryptedField()
  @Column({ type: 'date', nullable: true })
  @Exclude()
  driverLicenseIssueDate!: Date;

  @Column({ type: 'enum', enum: LicenseStatus, default: LicenseStatus.PENDING })
  licenseStatus!: LicenseStatus;

  @Column({ type: 'text', nullable: true })
  licenseRejectReason?: string;
}