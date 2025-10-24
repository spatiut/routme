import { Entity, PrimaryColumn, OneToOne, JoinColumn, Column } from 'typeorm';
import { User } from './user.entity';
import { Exclude } from 'class-transformer';
import { IdentityStatus } from '../../lib/enum/identity-status.enum';
import { EncryptedField } from '../../lib/encryption/encrypted-field.decorator';
@Entity()
export class HostProfile {
  @PrimaryColumn()
  id!: number;

  @OneToOne(() => User)
  @JoinColumn({ name: 'id' })
  user!: User;

  @Column({ nullable: true })
  hostName!: string;

  @EncryptedField()
  @Column({ nullable: true, type: 'text' })
  @Exclude()
  identitySerialNumber!: string;

  @EncryptedField()
  @Column({ nullable: true, type: 'text' })
  @Exclude()
  nationalIdentityNumber!: string;

  @Column({ nullable: true })
  nationalIdentityPhotoFrontUrl!: string;

  @Column({ nullable: true })
  nationalIdentityPhotoBackUrl!: string;

  @Column({ nullable: true })
  nationalIdentityPhotoFrontId!: string;

  @Column({ nullable: true })
  nationalIdentityPhotoBackId!: string;

  @Column({ nullable: true })
  profilePhotoUrl!: string;

  @Column({ nullable: true })
  profilePhotoId!: string;
  
  @EncryptedField()
  @Column({ nullable: true, type: 'text' })
  bankAccountName!: string;

  @EncryptedField()
  @Column({ nullable: true, type: 'text' })
  bankAccountIban!: string;

  @Column({ type: 'boolean', default: false, nullable: true })
  isBankInfoFilled!: boolean;

  @Column({ default: 0 })
  totalTrips!: number;

  @Column({ type: 'enum', enum: IdentityStatus, default: IdentityStatus.PENDING })
  identityStatus!: IdentityStatus;

  @Column({ type: 'text', nullable: true })
  identityRejectReason?: string;

  @Column({ type: 'int', default: 0 })
  totalEarnings!: number;

  @Column({ type: 'decimal', precision: 2, scale: 1, default: 3.0 })
  averageRating!: number;

  @Column({ default: 0 })
  reviewCount!: number;
}