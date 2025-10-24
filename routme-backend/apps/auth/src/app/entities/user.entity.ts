import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  OneToOne,
  Index,
} from 'typeorm';
import { RefreshToken } from './refresh-token.entity';
import { RenterProfile } from './renter.entity';
import { HostProfile } from './host.entity';
import { Exclude } from 'class-transformer';
import { Role } from '../../lib/enum/role.enum';
import { FavoriteVehicle } from './favorite-vehicle.entity';
import { EncryptedField } from '../../lib/encryption/encrypted-field.decorator';
@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  firstName!: string;

  @Column({ nullable: true })
  middleName?: string;

  @Column()
  lastName!: string;

  @Column({ type: 'enum', enum: ['male', 'female', 'other'], nullable: true })
  gender?: 'male' | 'female' | 'other';

  @Column({ type: 'date', nullable: true })
  dateOfBirth?: Date;

  @Column({ unique: true })
  @Index({ unique: true })
  email!: string;

  @Exclude()
  @Column()
  password!: string;

  @EncryptedField()
  @Column({ nullable: true, type: 'text' })
  phoneNumber?: string;

  @Column({ nullable: true })
  country?: string;

  @Column({ nullable: true })
  city?: string;

  @Column({ nullable: true })
  district?: string;

  @EncryptedField()
  @Column({ nullable: true, type: 'text' })
  fullAddress?: string;

  @EncryptedField()
  @Column({ nullable: true, type: 'text' })
  postalCode!: string;

  @Exclude()
  @Column({ nullable: true, type: 'varchar' })
  resetPasswordToken?: string | null;

  @Exclude()
  @Column({ nullable: true, type: 'timestamp' })
  resetPasswordExpires?: Date | null;

  @Column({ default: false })
  isIdentityVerified!: boolean;

  @Column({ default: false })
  isLicenceVerified!: boolean;

  @Column({ default: false })
  isVerified!: boolean;

  @Exclude()
  @Column({ type: 'text', nullable: true })
  verifyToken!: string | null;

  @Exclude()
  @Column({ type: 'timestamp', nullable: true })
  verifyTokenExpires!: Date | null;

  @OneToMany(() => RefreshToken, (token) => token.user)
  refreshTokens!: RefreshToken[];

  @Column({ type: 'enum', enum: Role, default: Role.USER })
  role!: Role;

  @Column({ type: 'boolean', default: false })
  isRenter!: boolean;

  @Column({ type: 'boolean', default: false })
  isHost!: boolean;

  @OneToOne(() => RenterProfile, (renterProfile) => renterProfile.user, { cascade: true })
  renterProfile?: RenterProfile;

  @OneToOne(() => HostProfile, (hostProfile) => hostProfile.user, { cascade: true })
  hostProfile?: HostProfile;

  @OneToMany(() => FavoriteVehicle, (fav) => fav.user)
  favorites!: FavoriteVehicle[];

  // OAuth fields
  @Column({ default: false })
  isOAuthUser!: boolean;

  @Column({ nullable: true })
  oAuthProvider?: string;

  @Column({ nullable: true })
  oAuthId?: string;

  // Security fields
  @Column({ default: false })
  isMfaEnabled!: boolean;

  @Column({ nullable: true })
  lastLoginAt?: Date;

  @Column({ nullable: true })
  lastLoginIp?: string;

  @Column({ default: 0 })
  failedLoginAttempts!: number;

  @Column({ nullable: true })
  accountLockedUntil?: Date;

  @Column({ default: false })
  requirePasswordChange!: boolean;
}