import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, Index } from 'typeorm';
import { User } from '../../app/entities/user.entity';

@Entity()
@Index(['userId', 'isActive'])
@Index(['tokenHash', 'isActive'])
export class UserSession {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  userId!: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user!: User;

  @Column()
  tokenHash!: string; // Hash of the access token

  @Column()
  refreshTokenHash!: string; // Hash of the refresh token

  @Column({ default: true })
  isActive!: boolean;

  @Column({ nullable: true })
  deviceInfo!: string; // JSON string of device information

  @Column({ nullable: true })
  ipAddress!: string;

  @Column({ nullable: true })
  userAgent!: string;

  @Column({ nullable: true })
  location!: string; // Country/City if available

  @Column({ nullable: true })
  lastActivity!: Date;

  @CreateDateColumn()
  createdAt!: Date;

  @Column({ nullable: true })
  expiresAt!: Date;

  @Column({ nullable: true })
  revokedAt!: Date;

  @Column({ nullable: true })
  revokedReason!: string; // 'logout', 'expired', 'security', 'admin'
}
