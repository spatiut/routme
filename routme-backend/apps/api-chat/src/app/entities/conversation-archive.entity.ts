import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

@Entity('conversation_archive')
@Index(['originalConversationId'])
@Index(['bookingId'])
@Index(['hostId'])
@Index(['renterId'])
@Index(['archivedAt'])
@Index(['deletedBy'])
export class ConversationArchive {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  originalConversationId!: string; // Reference to original conversation ID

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

  @CreateDateColumn()
  originalCreatedAt!: Date; // When the original conversation was created

  @Column({ type: 'timestamp', nullable: true })
  lastMessageAt?: Date;

  @Column({ default: false })
  wasArchived!: boolean; // Was it archived before deletion?

  @Column({ default: false })
  wasFlagged!: boolean;

  @Column({ default: false })
  wasClosed!: boolean;

  // Archive metadata
  @CreateDateColumn()
  archivedAt!: Date; // When it was moved to archive

  @Column()
  deletedBy!: number; // User ID who deleted/archived the conversation

  @Column({ nullable: true })
  deletionReason?: string;

  @Column()
  originalMessageCount!: number;

  // Compressed and encrypted message data
  @Column({ type: 'jsonb' })
  compressedData!: {
    originalMessageCount: number;
    compressedSize: number;
    compressionDate: Date;
    messagesArchive: string; // Encrypted/compressed messages
    
    // Encryption metadata
    isEncrypted: boolean;
    encryptionMetadata?: {
      iv: string; // Base64 encoded initialization vector
      authTag: string; // Base64 encoded authentication tag
      saltForKeyDerivation?: string; // Base64 encoded salt
      encryptionDate: Date;
      algorithm: string; // 'aes-256-gcm'
    };
  };

  // Archive type for different reasons
  @Column({
    type: 'enum',
    enum: ['user_deletion', 'admin_deletion', 'system_cleanup', 'user_archive'],
    default: 'user_deletion',
  })
  archiveType!: 'user_deletion' | 'admin_deletion' | 'system_cleanup' | 'user_archive';

  // Retention policy
  @Column({ type: 'timestamp', nullable: true })
  retentionExpiresAt?: Date; // When this archive can be permanently deleted
} 