import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, JoinColumn, Index } from 'typeorm';
import { Conversation } from './conversation.entity';

@Entity()
@Index(['conversationId'])
@Index(['senderId'])
@Index(['createdAt'])
export class Message {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  conversationId!: string;

  @ManyToOne(() => Conversation, (conversation) => conversation.messages)
  @JoinColumn({ name: 'conversationId' })
  conversation!: Conversation;

  @Column()
  senderId!: string;

  @Column('text')
  text!: string;

  @Column({ type: 'enum', enum: ['text', 'image', 'file'], default: 'text' })
  type!: 'text' | 'image' | 'file';

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  @Column({ default: false })
  isRead!: boolean;

  @Column({ type: 'timestamp', nullable: true })
  readAt?: Date;

  @Column({ nullable: true })
  readBy?: string;

  @CreateDateColumn()
  createdAt!: Date;
}