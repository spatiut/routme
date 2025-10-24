import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany, Index } from 'typeorm';
import { Message } from './message.entity';

@Entity()
@Index(['bookingId'])
@Index(['hostId'])
@Index(['renterId'])
@Index(['lastMessageAt'])
export class Conversation {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  bookingId!: string;

  @Column()
  hostId!: number;

  @Column()
  hostName!: string;

  @Column()
  hostProfilePhotoUrl!: string;

  @Column()
  renterId!: number;

  @Column()
  renterName!: string;

  @Column()
  renterProfilePhotoUrl!: string;

  @OneToMany(() => Message, (message) => message.conversation)
  messages!: Message[];

  @CreateDateColumn()
  createdAt!: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastMessageAt!: Date;

  @Column({ default: false })
  isArchived!: boolean;

  @Column({ default: false })
  isFlagged!: boolean;

  @Column({ default: false })
  isClosed!: boolean;
}