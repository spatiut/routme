import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';
import { User } from './user.entity';

@Entity()
export class RefreshToken {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  token!: string;

  @ManyToOne(() => User, (user) => user.refreshTokens, { onDelete: 'CASCADE' })
  user!: User;

  @CreateDateColumn()
  createdAt!: Date;

  @Column()
  expiresAt!: Date;

  @Column({ nullable: true })
  ipAddress!: string;

  @Column({ nullable: true })
  userAgent!: string;

  // Token rotation fields
  @Column({ nullable: true })
  parentTokenId?: number; // For token rotation tracking

  @Column({ default: false })
  isRotated!: boolean; // Track if this token was rotated

  @Column({ nullable: true })
  rotatedAt?: Date; // When this token was rotated

  @Column({ default: 0 })
  rotationCount!: number; // How many times this token has been rotated

  @Column({ default: true })
  isActive!: boolean; // Track if token is still valid
}