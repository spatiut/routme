import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn } from 'typeorm';
import { User } from '../../app/entities/user.entity';

@Entity()
export class MfaSettings {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  userId!: number;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: User;

  @Column({ default: false })
  isEnabled!: boolean;

  @Column({ nullable: true })
  secret!: string;

  @Column({ nullable: true })
  backupCodes!: string; // JSON string of backup codes

  @Column({ default: false })
  isVerified!: boolean;

  @Column({ nullable: true })
  lastUsedAt!: Date;

  @Column({ default: 'totp' }) // totp, sms, email
  method!: string;

  @Column({ nullable: true })
  phoneNumber!: string;

  @Column({ nullable: true })
  email!: string;
}
