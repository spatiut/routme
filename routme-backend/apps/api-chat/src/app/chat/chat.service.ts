// apps/api-chat/src/chat.service.ts
import { BadRequestException, Injectable, InternalServerErrorException, UnauthorizedException, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Conversation } from '../entities/conversation.entity';
import { Message } from '../entities/message.entity';
import { ConversationArchive } from '../entities/conversation-archive.entity';
import { firstValueFrom } from 'rxjs';
import { ClientProxy } from '@nestjs/microservices';
import { ChatGateway } from './chat.gateway';
import { LoggerService } from '../../lib/logger/logger.service';
import { EncryptionUtil } from '../../lib/utils/encryption.util';

// Interfaces for better type safety
export interface UserInfo {
  id: string;
  name: string;
  profilePhotoUrl?: string;
}

export interface ConversationParticipant {
  id: number;
  name: string;
  role: 'host' | 'renter';
  profilePhotoUrl?: string;
}

export interface RoomInfo {
  bookingId: string;
  userCount: number;
  onlineUsers: string[];
  participants: ConversationParticipant[];
}

export interface MessageHistorySync {
  messages: Message[];
  participants: ConversationParticipant[];
  roomInfo: RoomInfo;
}

export interface BookingData {
  id: string;
  hostId: number;
  renterId: number;
  hostFullName?: string;
  renterFullName?: string;
  hostProfilePhotoUrl?: string;
  renterProfilePhotoUrl?: string;
  startDate: string;
  endDate: string;
  totalPrice?: string;
  status?: string;
  vehicleId?: number;
}

export interface InboxContextItem extends BookingData {
  hasConversation: boolean;
  onlineUsers: string[];
  userCount: number;
}

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(Conversation)
    private readonly conversationRepo: Repository<Conversation>,
    @InjectRepository(Message)
    private readonly messageRepo: Repository<Message>,
    @InjectRepository(ConversationArchive)
    private readonly conversationArchiveRepo: Repository<ConversationArchive>,
    @Inject('BOOKING_SERVICE')
    private readonly bookingClient: ClientProxy,
    @Inject('AUTH_SERVICE')
    private readonly authClient: ClientProxy,
    @Inject('NOTIFICATION_SERVICE')
    private readonly notificationClient: ClientProxy,
    private readonly chatGateway: ChatGateway,
    private readonly logger: LoggerService,
  ) {}

  // Default avatar as a data URI (50x50 gray circle with user icon)
  private readonly DEFAULT_AVATAR = "data:image/svg+xml,%3csvg width='50' height='50' xmlns='http://www.w3.org/2000/svg'%3e%3crect width='50' height='50' fill='%23e5e7eb'/%3e%3cpath d='M25 10a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM11.25 37.5a13.75 13.75 0 1 1 27.5 0v2.5H11.25v-2.5z' fill='%23a1a1aa'/%3e%3c/svg%3e";

  // ==================== CONVERSATION MANAGEMENT ====================

  /**
   * Get conversation by booking ID (only active conversations)
   */
  private async getConversationByBookingId(bookingId: string): Promise<Conversation | null> {
    return await this.conversationRepo.findOne({
      where: { bookingId },
      relations: ['messages'],
      order: { messages: { createdAt: 'ASC' } },
    });
  }

  async getConversationForFrontend(bookingId: string, currentUserId: string) {
    this.logger.debug(`Getting conversation for frontend | bookingId=${bookingId}, userId=${currentUserId}`);
    
    const conv = await this.getConversationByBookingId(bookingId);
    if (!conv) {
      this.logger.warn(`No conversation found for bookingId: ${bookingId}`);
      return null;
    }

    // Check if booking is still active
    const bookingStatus = await this.isBookingActive(bookingId);
    
    // Get booking info to determine current user's role
    const booking = await this.conversationRepo.query(
      'SELECT "hostId", "renterId" FROM booking WHERE id = $1',
      [bookingId]
    );
    
    if (!booking || booking.length === 0) {
      // Booking not found in main table, check if it was archived
      if (!bookingStatus.isActive) {
        this.logger.warn(`Booking completed/archived for bookingId: ${bookingId}`);
        // Still return conversation info but mark as completed
        const currentUserIdNumber = parseInt(currentUserId, 10);
        const isCurrentUserHost = conv.hostId === currentUserIdNumber;
        const isCurrentUserRenter = conv.renterId === currentUserIdNumber;
        
        if (!isCurrentUserHost && !isCurrentUserRenter) {
          this.logger.warn(`User has no access to completed booking conversation | userId=${currentUserId}, bookingId=${bookingId}`);
          return null;
        }

        // Get user info for both participants from conversation data
        const otherUser = isCurrentUserHost 
          ? {
              id: conv.renterId.toString(),
              fullName: conv.renterName,
              profilePhotoUrl: conv.renterProfilePhotoUrl || this.DEFAULT_AVATAR
            }
          : {
              id: conv.hostId.toString(),
              fullName: conv.hostName,
              profilePhotoUrl: conv.hostProfilePhotoUrl || this.DEFAULT_AVATAR
            };

        return {
          id: conv.bookingId,
          bookingId: conv.bookingId,
          currentUserId: currentUserId,
          hostFullName: conv.hostName,
          renterFullName: conv.renterName,
          hostProfilePhotoUrl: conv.hostProfilePhotoUrl,
          renterProfilePhotoUrl: conv.renterProfilePhotoUrl,
          hostId: conv.hostId,
          renterId: conv.renterId,
          lastMessageAt: conv.lastMessageAt,
          isArchived: conv.isArchived,
          isFlagged: conv.isFlagged,
          isClosed: conv.isClosed,
          createdAt: conv.createdAt,
          otherUser: otherUser,
          isBookingCompleted: true, // Mark as completed
          bookingStatus: 'completed'
        };
      } else {
        this.logger.warn(`No booking found for bookingId: ${bookingId}`);
        return null;
      }
    }
    
    const bookingData = booking[0];
    const currentUserIdNumber = parseInt(currentUserId, 10);
    
    // Determine if current user is host or renter
    const isCurrentUserHost = bookingData.hostId === currentUserIdNumber;
    const isCurrentUserRenter = bookingData.renterId === currentUserIdNumber;
    
    this.logger.debug(`User role check | userId=${currentUserIdNumber}, hostId=${bookingData.hostId}, renterId=${bookingData.renterId}, isHost=${isCurrentUserHost}, isRenter=${isCurrentUserRenter}`);
    
    // Get user info for both participants
    const [hostInfo, renterInfo] = await Promise.all([
      this.getUserInfo(bookingData.hostId.toString()),
      this.getUserInfo(bookingData.renterId.toString()),
    ]);
    
    // Determine other user info based on current user's role
    const otherUser = isCurrentUserHost 
      ? {
          id: bookingData.renterId.toString(),
          fullName: renterInfo.name,
          profilePhotoUrl: renterInfo.profilePhotoUrl || this.DEFAULT_AVATAR
        }
      : {
          id: bookingData.hostId.toString(),
          fullName: hostInfo.name,
          profilePhotoUrl: hostInfo.profilePhotoUrl || this.DEFAULT_AVATAR
        };
    
    // Return conversation in frontend-expected format
    const result = {
      id: conv.bookingId,
      bookingId: conv.bookingId,
      currentUserId: currentUserId,
      hostFullName: hostInfo.name,
      renterFullName: renterInfo.name,
      hostProfilePhotoUrl: hostInfo.profilePhotoUrl,
      renterProfilePhotoUrl: renterInfo.profilePhotoUrl,
      hostId: bookingData.hostId,
      renterId: bookingData.renterId,
      lastMessageAt: conv.lastMessageAt,
      isArchived: conv.isArchived,
      isFlagged: conv.isFlagged,
      isClosed: conv.isClosed,
      createdAt: conv.createdAt,
      otherUser: otherUser,
      isBookingCompleted: !bookingStatus.isActive,
      bookingStatus: bookingStatus.isActive ? 'active' : 'completed',
      // Add booking end info if available
      ...(bookingStatus.endDate && bookingStatus.endTime && {
        bookingEndDate: bookingStatus.endDate,
        bookingEndTime: bookingStatus.endTime,
        isReturnedByHost: bookingStatus.isReturnedByHost,
        isReturnedByRenter: bookingStatus.isReturnedByRenter,
      })
    };
    
    this.logger.debug(`Conversation data prepared for frontend | bookingId=${bookingId}, isActive=${bookingStatus.isActive}`);
    return result;
  }

  async getMessages(bookingId: string) {
    const conv = await this.getConversationByBookingId(bookingId);
    if (!conv) return [];
    
    // Transform messages to match frontend expected format
    const messages = conv.messages.map(msg => ({
      id: msg.id,
      content: msg.text, // Map text to content
      text: msg.text, // Keep text for backward compatibility
      type: 'text' as const,
      status: 'sent' as const,
      senderId: msg.senderId,
      chatId: msg.conversationId,
      createdAt: msg.createdAt.toISOString(),
      updatedAt: msg.createdAt.toISOString(), // Use createdAt as updatedAt
      // Add required fields that frontend expects
      chat: {
        id: msg.conversationId,
        participants: [],
        createdAt: conv.createdAt.toISOString(),
        updatedAt: conv.createdAt.toISOString() // Use createdAt as updatedAt
      },
      sender: {
        id: parseInt(msg.senderId) || 0,
        email: '',
        firstName: '',
        lastName: '',
        phoneNumber: '',
        role: 'user' as const,
        isVerified: true,
        isHost: false,
        isRenter: false,
        isIdentityVerified: false,
        isLicenceVerified: false
      }
    }));
    
    this.logger.log(`📨 Returning ${messages.length} messages for booking ${bookingId}`);
    return messages as any; // Type assertion to avoid TypeScript conflicts
  }

  // ==================== USER MANAGEMENT ====================

  /**
   * Get user information from auth service
   */
  private async getUserInfo(userId: string): Promise<UserInfo> {
    try {
      this.logger.debug(`Getting user info for userId: ${userId}`);
      
      const userInfo = await firstValueFrom(
        this.authClient.send('auth:get-user-public', { userId })
      );
      
      this.logger.debug(`User info retrieved successfully for userId: ${userId}`);
      
      return {
        id: userId,
        name: userInfo.name,
        profilePhotoUrl: userInfo.profilePhotoUrl,
      };
    } catch (error) {
      this.logger.error(`Failed to get user info for ${userId}:`, error instanceof Error ? error.message : String(error));
      
      // Return fallback user info instead of throwing
      return {
        id: userId,
        name: `User ${userId}`,
        profilePhotoUrl: this.DEFAULT_AVATAR,
      };
    }
  }

  /**
   * Validate if user has access to a booking - Direct method without microservice
   */
  private async validateBookingAccessDirect(bookingId: string, userId: string): Promise<boolean> {
    try {
      // Validate inputs
      if (!bookingId || bookingId === 'undefined') {
        this.logger.error(`❌ Invalid bookingId: ${bookingId}`);
        return false;
      }
      
      if (!userId || userId === 'undefined') {
        this.logger.error(`❌ Invalid userId: ${userId}`);
        return false;
      }

      const userIdNumber = parseInt(userId, 10);
      this.logger.log(`🔍 Direct validation | bookingId=${bookingId}, userId=${userIdNumber}`);

      // Try to get booking info directly from the database
      // This is a temporary workaround until microservice communication is fixed
      try {
        const booking = await this.conversationRepo.query(
          'SELECT "hostId", "renterId" FROM booking WHERE id = $1',
          [bookingId]
        );

        if (!booking || booking.length === 0) {
          this.logger.warn(`❌ Booking not found: ${bookingId}`);
          return false;
        }

        const bookingData = booking[0];
        const isHost = bookingData.hostId === userIdNumber;
        const isRenter = bookingData.renterId === userIdNumber;
        const hasAccess = isHost || isRenter;

        this.logger.log(`🔍 Direct validation result | isHost=${isHost}, isRenter=${isRenter}, hasAccess=${hasAccess}`);
        return hasAccess;
      } catch (dbError) {
        this.logger.error('❌ Database query failed:', dbError instanceof Error ? dbError.message : String(dbError));
        return false;
      }
    } catch (error) {
      this.logger.error(`Failed to validate booking access directly:`, error instanceof Error ? error.message : String(error));
      return false;
    }
  }

  /**
   * Get conversation participants
   */
  async getConversationParticipants(bookingId: string): Promise<ConversationParticipant[]> {
    this.logger.log(`👥 Getting conversation participants | bookingId=${bookingId}`);
    
    try {
      // Get booking details directly from database
      const booking = await this.conversationRepo.query(
        'SELECT "hostId", "renterId", "hostFullName", "renterFullName", "hostProfilePhotoUrl", "renterProfilePhotoUrl" FROM booking WHERE id = $1',
        [bookingId]
      );

      if (!booking || booking.length === 0) {
        this.logger.warn(`⚠️ Booking not found for participants | bookingId=${bookingId}`);
        return [];
      }

      const bookingData = booking[0];
      const participants: ConversationParticipant[] = [];

      // Add host
      if (bookingData.hostId) {
        participants.push({
          id: parseInt(String(bookingData.hostId)),
          name: bookingData.hostFullName || 'Ev Sahibi',
          role: 'host',
          profilePhotoUrl: bookingData.hostProfilePhotoUrl,
        });
      }

      // Add renter
      if (bookingData.renterId) {
        participants.push({
          id: parseInt(String(bookingData.renterId)),
          name: bookingData.renterFullName || 'Kiracı',
          role: 'renter',
          profilePhotoUrl: bookingData.renterProfilePhotoUrl,
        });
      }

      this.logger.log(`✅ Found ${participants.length} participants for booking ${bookingId}`);
      return participants;
    } catch (error) {
      this.logger.error(`❌ Failed to get conversation participants:`, error instanceof Error ? error.message : String(error));
      return [];
    }
  }

  // ==================== ROOM MANAGEMENT ====================

  /**
   * Join a chat room for a booking
   */
  async joinRoom(bookingId: string, userId: string): Promise<any> { // Changed JoinRoomDto to any as it's not imported
    this.logger.log(`🚪 Room join | bookingId=${bookingId}, userId=${userId}`);
    
    // Validate access
    const hasAccess = await this.validateBookingAccessDirect(bookingId, userId);
    if (!hasAccess) {
      throw new UnauthorizedException('No access to this booking');
    }
    
    // Get user info for WebSocket
    const userInfo = await this.getUserInfo(userId);
    
    // Add user to room tracking in gateway (ensure consistent string user ID)
    this.chatGateway.addUserToRoom(String(userId), bookingId);
    
    const joinRoomDto: any = { // Changed JoinRoomDto to any
      bookingId,
      userId: String(userId), // Ensure consistent string user ID
      userName: userInfo.name,
    };
    
    this.logger.log(`✅ User joined room successfully | ${userInfo.name} (${userId})`);
    return joinRoomDto;
  }

  /**
   * Join a chat room without strict validation (for fallback scenarios)
   */
  async joinRoomSoft(bookingId: string, userId: string): Promise<any> { // Changed JoinRoomDto to any
    this.logger.log(`🚪 Soft room join | bookingId=${bookingId}, userId=${userId}`);
    
    // Get user info for WebSocket
    const userInfo = await this.getUserInfo(userId);
    
    // Add user to room tracking in gateway (ensure consistent string user ID)
    this.chatGateway.addUserToRoom(String(userId), bookingId);
    
    const joinRoomDto: any = { // Changed JoinRoomDto to any
      bookingId,
      userId: String(userId), // Ensure consistent string user ID
      userName: userInfo.name,
    };
    
    this.logger.log(`✅ User soft joined room successfully | ${userInfo.name} (${userId})`);
    return joinRoomDto;
  }

  /**
   * Leave a chat room
   */
  async leaveRoom(bookingId: string, userId: string): Promise<void> {
    this.logger.log(`🚪 Room leave | bookingId=${bookingId}, userId=${userId}`);
    
    // Remove user from room tracking in gateway (ensure consistent string user ID)
    this.chatGateway.removeUserFromRoom(String(userId), bookingId);
  }

  /**
   * Get room information including participants and online users
   */
  async getRoomInfo(bookingId: string): Promise<RoomInfo> {
    const participants = await this.getConversationParticipants(bookingId);
    
    return {
      bookingId,
      userCount: this.chatGateway.getRoomUserCount(bookingId),
      onlineUsers: this.chatGateway.getRoomUsersList(bookingId),
      participants,
    };
  }

  /**
   * Check if user is in a specific room
   */
  async isUserInRoom(userId: string, bookingId: string): Promise<boolean> {
    const isInRoom = this.chatGateway.isUserInRoom(String(userId), bookingId);
    this.logger.log(`🔍 Room membership check | userId=${userId}, bookingId=${bookingId}, isInRoom=${isInRoom}`);
    return isInRoom;
  }

  // ==================== MESSAGE MANAGEMENT ====================

  /**
   * Send a message with enhanced WebSocket integration
   */
  async sendMessage(data: { bookingId: string; senderId: string; text: string; type?: 'text' | 'image' | 'file'; metadata?: Record<string, any> }) {
    this.logger.log(`💬 Message sending started | bookingId=${data.bookingId}, senderId=${data.senderId}, text=${data.text}`);
    this.logger.log(`💬 Full message data:`, JSON.stringify(data, null, 2));
  
    // Validate input data
    if (!data.bookingId || data.bookingId === 'undefined') {
      this.logger.error(`❌ Invalid bookingId in message data: ${data.bookingId}`);
      throw new BadRequestException('Invalid booking ID');
    }
    
    if (!data.senderId || data.senderId === 'undefined') {
      this.logger.error(`❌ Invalid senderId in message data: ${data.senderId}`);
      throw new BadRequestException('Invalid sender ID');
    }

    // 1. Check if booking is still active (prevent messages in completed bookings)
    const bookingStatus = await this.isBookingActive(data.bookingId);
    
    if (!bookingStatus.isActive) {
      this.logger.warn(`🔒 Message blocked - booking completed | bookingId=${data.bookingId}, senderId=${data.senderId}`);
      throw new BadRequestException('Bu rezervasyon tamamlandığı için mesaj gönderilemez.');
    }
  
    // 2. Validate user has access to this booking
    const hasAccess = await this.validateBookingAccessDirect(data.bookingId, data.senderId);
    if (!hasAccess) {
      this.logger.warn(`⛔ Unauthorized message attempt | userId=${data.senderId}, bookingId=${data.bookingId}`);
      throw new UnauthorizedException('No access to this booking');
    }

    // 3. Check if user is in the room, if not add them
    const isInRoom = await this.isUserInRoom(data.senderId, data.bookingId);
    if (!isInRoom) {
      this.logger.log(`🔄 User not in room, adding them automatically | userId=${data.senderId}, bookingId=${data.bookingId}`);
      try {
        // Try to add user to room without strict validation (ensure consistent string user ID)
        this.chatGateway.addUserToRoom(String(data.senderId), data.bookingId);
        this.logger.log(`✅ User automatically added to room | userId=${data.senderId}, bookingId=${data.bookingId}`);
      } catch (roomError) {
        this.logger.warn(`⚠️ Failed to add user to room, but continuing with message send:`, roomError instanceof Error ? roomError.message : String(roomError));
        // Continue with message sending even if room joining fails
      }
    }
  
    // 4. Check existing conversation
    let conv = await this.getConversationByBookingId(data.bookingId);
  
    if (conv?.isArchived) {
      this.logger.warn(`📁 Message rejected for archived conversation | bookingId=${data.bookingId}`);
      throw new BadRequestException('This conversation is archived. Cannot send new messages.');
    }
  
    // 5. Ensure conversation exists
    if (!conv) {
      conv = await this.ensureConversationExists(data.bookingId);
    } else {
      // Update last message timestamp
      conv.lastMessageAt = new Date();
      await this.conversationRepo.save(conv);
    }
  
    // 6. Create and save message
    const msg = this.messageRepo.create({
      conversationId: conv.id,
      senderId: data.senderId,
      text: data.text,
    });
  
    const savedMsg = await this.messageRepo.save(msg);
    this.logger.log(`✅ Message saved successfully | messageId=${savedMsg.id}`);
    
    // 7. Get sender info for WebSocket
    const senderInfo = await this.getUserInfo(data.senderId);
    
    // 8. Emit message via WebSocket
    const chatMessage: any = { // Changed ChatMessage to any
      id: savedMsg.id,
      bookingId: data.bookingId,
      content: savedMsg.text,
      senderId: data.senderId,
      senderName: senderInfo.name,
      timestamp: savedMsg.createdAt,
      type: data.type || 'text',
      metadata: data.metadata,
    };

    this.chatGateway.emitNewMessage(data.bookingId, chatMessage);
    this.logger.log(`📡 Message emitted via WebSocket | messageId=${savedMsg.id}`);

    // Send push notification to other participants
    try {
      await this.sendChatNotification(data.bookingId, data.senderId, senderInfo.name);
    } catch (notificationError) {
      this.logger.warn(`⚠️ Failed to send chat notification: ${notificationError instanceof Error ? notificationError.message : String(notificationError)}`);
      // Don't fail the message send if notification fails
    }
  
    // Return message in frontend-expected format
    return {
      id: savedMsg.id,
      content: savedMsg.text,
      text: savedMsg.text,
      type: 'text' as const,
      status: 'sent' as const,
      senderId: savedMsg.senderId,
      chatId: savedMsg.conversationId,
      createdAt: savedMsg.createdAt.toISOString(),
      updatedAt: savedMsg.createdAt.toISOString(),
      chat: {
        id: savedMsg.conversationId,
        participants: [],
        createdAt: conv.createdAt.toISOString(),
        updatedAt: conv.createdAt.toISOString()
      },
      sender: {
        id: parseInt(savedMsg.senderId) || 0,
        email: '',
        firstName: '',
        lastName: '',
        phoneNumber: '',
        role: 'user' as const,
        isVerified: true,
        isHost: false,
        isRenter: false,
        isIdentityVerified: false,
        isLicenceVerified: false
      }
    } as any;
  }

  /**
   * Sync message history for a room
   */
  async syncMessageHistory(bookingId: string, userId: string): Promise<MessageHistorySync> {
    this.logger.log(`📚 Syncing message history | bookingId=${bookingId}, userId=${userId}`);

    // Check if booking is still active
    const bookingStatus = await this.isBookingActive(bookingId);
    
    if (!bookingStatus.isActive) {
      this.logger.warn(`📁 Message history sync blocked - booking completed | bookingId=${bookingId}, userId=${userId}`);
      throw new BadRequestException('Bu rezervasyon tamamlandığı için mesaj geçmişi erişilemez.');
    }

    // Validate access
    const hasAccess = await this.validateBookingAccessDirect(bookingId, userId);
    if (!hasAccess) {
      throw new UnauthorizedException('No access to this booking');
    }

    const [messages, participants, roomInfo] = await Promise.all([
      this.getMessages(bookingId),
      this.getConversationParticipants(bookingId),
      this.getRoomInfo(bookingId),
    ]);

    return {
      messages,
      participants,
      roomInfo,
    };
  }

  // ==================== CONVERSATION CREATION ====================

  /**
   * Ensure conversation exists for a booking
   */
  private async ensureConversationExists(bookingId: string): Promise<Conversation> {
    let conv = await this.getConversationByBookingId(bookingId);
    
    if (conv) {
      return conv;
    }

    this.logger.log(`🆕 Creating new conversation | bookingId=${bookingId}`);

    // Get booking details directly from database
    try {
      const booking = await this.conversationRepo.query(
        'SELECT "hostId", "renterId", "hostFullName", "renterFullName", "hostProfilePhotoUrl", "renterProfilePhotoUrl" FROM booking WHERE id = $1',
        [bookingId]
      );

      if (!booking || booking.length === 0) {
        this.logger.error('❌ Booking not found in database');
        throw new InternalServerErrorException('Booking not found');
      }

      const bookingData = booking[0];

      // Get user information
      const [hostInfo, renterInfo] = await Promise.all([
        this.getUserInfo(bookingData.hostId.toString()),
        this.getUserInfo(bookingData.renterId.toString()),
      ]);

      // Create conversation
      conv = await this.conversationRepo.save({
        bookingId,
        hostId: bookingData.hostId,
        renterId: bookingData.renterId,
        hostName: hostInfo.name,
        hostProfilePhotoUrl: hostInfo.profilePhotoUrl,
        renterName: renterInfo.name,
        renterProfilePhotoUrl: renterInfo.profilePhotoUrl,
        lastMessageAt: new Date(),
        isArchived: false,
      });

      this.logger.log(`✅ Conversation created | conversationId=${conv.id}`);
      return conv;
    } catch (error) {
      this.logger.error('❌ Failed to create conversation:', error instanceof Error ? error.message : String(error));
      throw new InternalServerErrorException('Failed to create conversation');
    }
  }

  // ==================== INBOX & CONVERSATION LISTING ====================

  async getInboxContext(userId: string) {
    this.logger.log(`📥 Preparing inbox context | userId=${userId}`);
  
    if (!userId) {
      this.logger.warn('⛔ Invalid userId parameter');
      throw new BadRequestException('Invalid user ID');
    }
  
    try {
      // Get active bookings directly from database
      const activeBookings = await this.conversationRepo.query(
        `SELECT id, "vehicleId", "startDate", "endDate", "hostId", "renterId", 
                "hostFullName", "renterFullName", "hostProfilePhotoUrl", "renterProfilePhotoUrl",
                "totalPrice", status
         FROM booking 
         WHERE ("renterId" = $1 OR "hostId" = $1) 
         AND "isReturnedByHost" = false 
         AND "isReturnedByRenter" = false
         ORDER BY "startDate" ASC`,
        [parseInt(userId, 10)]
      );

      this.logger.log('📦 Active bookings:', activeBookings);

      const bookingIds = activeBookings.map((b: any) => b.id);
      this.logger.log('📄 Booking IDs:', bookingIds);

      const existingConversations = await this.conversationRepo.find({
        where: [
          { bookingId: In(bookingIds), hostId: parseInt(userId) },
          { bookingId: In(bookingIds), renterId: parseInt(userId) },
        ],
        select: ['bookingId'],
      });

      const existingBookingIds = existingConversations.map((c) => c.bookingId);

      // Fetch user profile photos for all unique host and renter IDs
      const uniqueUserIds = new Set<string>();
      activeBookings.forEach((booking: any) => {
        if (booking.hostId) uniqueUserIds.add(String(booking.hostId));
        if (booking.renterId) uniqueUserIds.add(String(booking.renterId));
      });

      // Fetch user info for all participants
      const userInfoPromises = Array.from(uniqueUserIds).map(async (uid) => {
        try {
          return await this.getUserInfo(uid);
        } catch (error) {
          this.logger.warn(`⚠️ Failed to get user info for ${uid}:`, error instanceof Error ? error.message : String(error));
          return {
            id: uid,
            name: `User ${uid}`,
            profilePhotoUrl: undefined,
          };
        }
      });

      const userInfos = await Promise.all(userInfoPromises);
      const userInfoMap = new Map(userInfos.map(user => [user.id, user]));

      const result = activeBookings.map((booking: any) => {
        const hostInfo = userInfoMap.get(String(booking.hostId));
        const renterInfo = userInfoMap.get(String(booking.renterId));
        
        return {
          ...booking,
          hasConversation: existingBookingIds.includes(booking.id),
          onlineUsers: this.chatGateway.getRoomUsersList(booking.id),
          userCount: this.chatGateway.getRoomUserCount(booking.id),
          // Use fresh user info from auth service, fallback to booking data
          hostFullName: hostInfo?.name || booking.hostFullName || 'Ev Sahibi',
          renterFullName: renterInfo?.name || booking.renterFullName || 'Kiracı',
          hostProfilePhotoUrl: hostInfo?.profilePhotoUrl || booking.hostProfilePhotoUrl,
          renterProfilePhotoUrl: renterInfo?.profilePhotoUrl || booking.renterProfilePhotoUrl,
          // Ensure consistent string user IDs for frontend comparison
          hostId: booking.hostId ? String(booking.hostId) : undefined,
          renterId: booking.renterId ? String(booking.renterId) : undefined,
        };
      });

      this.logger.log(`✅ Inbox context completed | ${result.length} records`);
      return result;
    } catch (error) {
      this.logger.error('❌ Failed to get inbox context:', error instanceof Error ? error.message : String(error));
      throw new InternalServerErrorException('Failed to get inbox context');
    }
  }

  // ==================== CONVERSATION DELETION & ARCHIVING ====================

  /**
   * Check if a booking is still active (exists in main booking table)
   * Returns true if booking is active, false if completed/archived
   */
  private async isBookingActive(bookingId: string): Promise<{
    isActive: boolean;
    bookingStatus?: string;
    endDate?: string;
    endTime?: string;
    isReturnedByHost?: boolean;
    isReturnedByRenter?: boolean;
  }> {
    try {
      const booking = await this.conversationRepo.query(
        'SELECT status, "endDate", "endTime", "isReturnedByHost", "isReturnedByRenter" FROM booking WHERE id = $1',
        [bookingId]
      );

      if (!booking || booking.length === 0) {
        // Booking not found in main table, it's either completed/archived or never existed
        return { isActive: false };
      }

      const bookingData = booking[0];
      
      // Check if booking is completed (both parties returned)
      const isCompleted = bookingData.isReturnedByHost && bookingData.isReturnedByRenter;
      
      return {
        isActive: !isCompleted, // Active if not completed
        bookingStatus: bookingData.status,
        endDate: bookingData.endDate,
        endTime: bookingData.endTime,
        isReturnedByHost: bookingData.isReturnedByHost,
        isReturnedByRenter: bookingData.isReturnedByRenter,
      };
    } catch (error) {
      this.logger.error('❌ Failed to check booking status:', error instanceof Error ? error.message : String(error));
      // In case of error, assume booking is active for safety
      return { isActive: true };
    }
  }

  /**
   * Delete a conversation by moving it to the archive table
   * Only allowed after booking period has ended and been completed
   */
  async deleteConversation(bookingId: string, userId: string, reason?: string): Promise<{ success: boolean; message: string }> {
    this.logger.log(`🗑️ Deleting conversation | bookingId=${bookingId}, userId=${userId}, reason=${reason}`);

    // First check if booking is still active
    const bookingStatus = await this.isBookingActive(bookingId);
    
    if (bookingStatus.isActive) {
      this.logger.warn(`🔒 Conversation deletion blocked - booking still active | bookingId=${bookingId}, userId=${userId}`);
      
      // Provide detailed message based on booking status
      let lockMessage = 'Bu konuşma aktif rezervasyon döneminde silinemez.';
      
      if (bookingStatus.endDate && bookingStatus.endTime) {
        const endDateTime = new Date(`${bookingStatus.endDate}T${bookingStatus.endTime}`);
        const now = new Date();
        
        if (now < endDateTime) {
          // Booking hasn't ended yet
          lockMessage = `Bu konuşma rezervasyon süresi bitene kadar silinemez. (Bitiş: ${endDateTime.toLocaleDateString('tr-TR')} ${endDateTime.toLocaleTimeString('tr-TR')})`;
        } else {
          // Booking ended but not both parties confirmed return
          const pendingActions = [];
          if (!bookingStatus.isReturnedByHost) pendingActions.push('ev sahibi teslim alması');
          if (!bookingStatus.isReturnedByRenter) pendingActions.push('kiracı teslim etmesi');
          
          lockMessage = `Bu konuşma ${pendingActions.join(' ve ')} tamamlanana kadar silinemez.`;
        }
      }
      
      throw new BadRequestException(lockMessage);
    }

    this.logger.log(`✅ Booking completed, conversation deletion allowed | bookingId=${bookingId}`);

    // Get the conversation first to validate access
    const conversation = await this.conversationRepo.findOne({
      where: { bookingId },
      relations: ['messages'],
    });

    if (!conversation) {
      this.logger.warn(`❌ Conversation not found for deletion | bookingId=${bookingId}`);
      throw new BadRequestException('Konuşma bulunamadı.');
    }

    // Validate user has access to this conversation based on conversation participants
    const userIdNumber = parseInt(userId);
    const isHost = conversation.hostId === userIdNumber;
    const isRenter = conversation.renterId === userIdNumber;
    const hasConversationAccess = isHost || isRenter;

    if (!hasConversationAccess) {
      this.logger.warn(`⛔ Unauthorized conversation deletion attempt | userId=${userId}, bookingId=${bookingId}, hostId=${conversation.hostId}, renterId=${conversation.renterId}`);
      throw new UnauthorizedException('Bu konuşmayı silme yetkiniz yok.');
    }

    this.logger.log(`✅ User has conversation access | userId=${userIdNumber}, isHost=${isHost}, isRenter=${isRenter}`);

    try {
      // Archive and compress messages
      const archiveResult = await this.archiveConversationMessages(conversation);
      
      // Create archive record
      const conversationArchive = this.conversationArchiveRepo.create({
        originalConversationId: conversation.id,
        bookingId: conversation.bookingId,
        hostId: conversation.hostId,
        hostName: conversation.hostName,
        hostProfilePhotoUrl: conversation.hostProfilePhotoUrl,
        renterId: conversation.renterId,
        renterName: conversation.renterName,
        renterProfilePhotoUrl: conversation.renterProfilePhotoUrl,
        originalCreatedAt: conversation.createdAt,
        lastMessageAt: conversation.lastMessageAt,
        wasArchived: conversation.isArchived,
        wasFlagged: conversation.isFlagged,
        wasClosed: conversation.isClosed,
        deletedBy: userIdNumber,
        deletionReason: reason || 'User requested deletion after booking completion',
        originalMessageCount: conversation.messages?.length || 0,
        compressedData: archiveResult,
        archiveType: 'user_deletion',
        // Set retention policy (e.g., 2 years)
        retentionExpiresAt: new Date(Date.now() + 2 * 365 * 24 * 60 * 60 * 1000),
      });

      // Save to archive table
      await this.conversationArchiveRepo.save(conversationArchive);

      // Delete all messages first (due to foreign key constraint)
      if (conversation.messages && conversation.messages.length > 0) {
        await this.messageRepo.remove(conversation.messages);
      }

      // Delete the original conversation
      await this.conversationRepo.remove(conversation);

      // Remove user from WebSocket room if they're connected
      this.chatGateway.removeUserFromRoom(userId, bookingId);

      this.logger.log(`✅ Conversation moved to archive successfully | bookingId=${bookingId}, archived=${archiveResult.originalMessageCount} messages`);
      
      return {
        success: true,
        message: `Konuşma başarıyla silindi.`
      };
    } catch (error) {
      this.logger.error(`❌ Failed to delete conversation | bookingId=${bookingId}:`, error instanceof Error ? error.message : String(error));
      throw new InternalServerErrorException('Konuşma silinirken bir hata oluştu.');
    }
  }

  /**
   * Archive and compress conversation messages to save space and encrypt them for security
   */
  private async archiveConversationMessages(conversation: Conversation): Promise<{
    originalMessageCount: number;
    compressedSize: number;
    compressionDate: Date;
    messagesArchive: string;
    isEncrypted: boolean;
    encryptionMetadata?: {
      iv: string;
      authTag: string;
      saltForKeyDerivation?: string;
      encryptionDate: Date;
      algorithm: string;
    };
  }> {
    this.logger.log(`📦 Archiving and encrypting messages for conversation ${conversation.id}`);

    if (!conversation.messages || conversation.messages.length === 0) {
      return {
        originalMessageCount: 0,
        compressedSize: 0,
        compressionDate: new Date(),
        messagesArchive: '',
        isEncrypted: false,
      };
    }

    try {
      // Prepare messages for archiving (remove sensitive data, keep essential info)
      const messagesToArchive = conversation.messages.map(msg => ({
        id: msg.id,
        senderId: msg.senderId,
        text: msg.text,
        type: msg.type,
        createdAt: msg.createdAt,
        isRead: msg.isRead,
        readAt: msg.readAt,
      }));

      // Convert to JSON and compress using base64 encoding
      const originalJson = JSON.stringify(messagesToArchive);
      const originalSize = Buffer.byteLength(originalJson, 'utf8');
      
      // Compress the data first
      const compressedData = Buffer.from(originalJson).toString('base64');
      
      // Encrypt the compressed data
      // Generate encryption key from conversation ID and a secret
      const conversationSecret = process.env.CHAT_ENCRYPTION_SECRET || 'default-secret-change-in-production';
      const { key, salt } = EncryptionUtil.deriveKeyFromPassword(
        `${conversationSecret}-${conversation.id}`,
        undefined // Generate new salt each time
      );

      // Encrypt the compressed data
      const encryptedResult = EncryptionUtil.encrypt(compressedData, key);
      
      // Calculate final encrypted size
      const encryptedSize = Buffer.byteLength(encryptedResult.encrypted, 'utf8');

      this.logger.log(`📊 Archive stats | Original: ${originalSize} bytes, Compressed: ${Buffer.byteLength(compressedData, 'utf8')} bytes, Encrypted: ${encryptedSize} bytes`);
      this.logger.log(`🔐 Encryption applied using AES-256-GCM | Conversation: ${conversation.id}`);

      return {
        originalMessageCount: conversation.messages.length,
        compressedSize: encryptedSize, // Size of final encrypted data
        compressionDate: new Date(),
        messagesArchive: encryptedResult.encrypted, // Store encrypted data
        isEncrypted: true,
        encryptionMetadata: {
          iv: encryptedResult.iv,
          authTag: encryptedResult.authTag,
          saltForKeyDerivation: salt.toString('base64'),
          encryptionDate: new Date(),
          algorithm: 'aes-256-gcm',
        },
      };
    } catch (error) {
      this.logger.error('❌ Failed to archive and encrypt messages:', error instanceof Error ? error.message : String(error));
      throw new InternalServerErrorException('Mesajlar arşivlenirken ve şifrelenirken hata oluştu.');
    }
  }

  /**
   * Restore a deleted conversation (admin function)
   */
  async restoreConversation(bookingId: string, adminUserId: string): Promise<{ success: boolean; message: string }> {
    this.logger.log(`🔄 Restoring conversation | bookingId=${bookingId}, adminUserId=${adminUserId}`);

    const conversationArchive = await this.conversationArchiveRepo.findOne({
      where: { bookingId },
    });

    if (!conversationArchive) {
      throw new BadRequestException('Silinmiş konuşma bulunamadı.');
    }

    try {
      // Restore conversation by creating new active conversation
      const restoredConversation = this.conversationRepo.create({
        bookingId: conversationArchive.bookingId,
        hostId: conversationArchive.hostId,
        hostName: conversationArchive.hostName,
        hostProfilePhotoUrl: conversationArchive.hostProfilePhotoUrl,
        renterId: conversationArchive.renterId,
        renterName: conversationArchive.renterName,
        renterProfilePhotoUrl: conversationArchive.renterProfilePhotoUrl,
        lastMessageAt: conversationArchive.lastMessageAt,
        isArchived: conversationArchive.wasArchived,
        isFlagged: conversationArchive.wasFlagged,
        isClosed: conversationArchive.wasClosed,
      });

      await this.conversationRepo.save(restoredConversation);

      // TODO: Optionally restore messages from compressed data if needed
      // For now, we restore the conversation structure without the actual messages

      // Remove from archive
      await this.conversationArchiveRepo.remove(conversationArchive);

      this.logger.log(`✅ Conversation restored successfully | bookingId=${bookingId}`);
      
      return {
        success: true,
        message: 'Konuşma başarıyla geri yüklendi.'
      };
    } catch (error) {
      this.logger.error(`❌ Failed to restore conversation | bookingId=${bookingId}:`, error instanceof Error ? error.message : String(error));
      throw new InternalServerErrorException('Konuşma geri yüklenirken hata oluştu.');
    }
  }

  /**
   * Get archived/deleted conversations (admin function)
   */
  async getArchivedConversations(limit = 50, offset = 0): Promise<{
    conversations: any[];
    total: number;
    totalSize: number;
  }> {
    this.logger.log(`📋 Getting archived conversations | limit=${limit}, offset=${offset}`);

    const [conversations, total] = await this.conversationArchiveRepo.findAndCount({
      order: { retentionExpiresAt: 'DESC' }, // Order by retention expiration
      take: limit,
      skip: offset,
    });

    // Calculate total archived size
    const totalSize = conversations.reduce((sum, conv) => {
      return sum + (conv.compressedData?.compressedSize || 0);
    }, 0);

    const result = conversations.map(conv => ({
      id: conv.id,
      bookingId: conv.bookingId,
      hostName: conv.hostName,
      renterName: conv.renterName,
      archivedAt: conv.archivedAt,
      deletedBy: conv.deletedBy,
      deletionReason: conv.deletionReason,
      messageCount: conv.originalMessageCount || 0,
      compressedSize: conv.compressedData?.compressedSize || 0,
      compressionRatio: conv.compressedData ? 
        ((1 - (conv.compressedData.compressedSize / (conv.originalMessageCount * 100))) * 100).toFixed(1) + '%' 
        : '0%',
      retentionExpiresAt: conv.retentionExpiresAt,
    }));

    return {
      conversations: result,
      total,
      totalSize,
    };
  }

  /**
   * Clean up old archived conversations (admin function)
   * Delete conversations that have been archived for more than specified days
   */
  async cleanupOldArchivedConversations(daysOld = 365): Promise<{ deletedCount: number; freedSpace: number }> {
    this.logger.log(`🧹 Cleaning up archived conversations older than ${daysOld} days`);

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const oldConversations = await this.conversationArchiveRepo
      .createQueryBuilder('conversationArchive')
      .where('conversationArchive.retentionExpiresAt < :cutoffDate', { cutoffDate })
      .getMany();

    let freedSpace = 0;
    for (const conv of oldConversations) {
      freedSpace += conv.compressedData?.compressedSize || 0;
    }

    await this.conversationArchiveRepo.remove(oldConversations);

    this.logger.log(`✅ Cleaned up ${oldConversations.length} old archived conversations, freed ${freedSpace} bytes`);

    return {
      deletedCount: oldConversations.length,
      freedSpace,
    };
  }

  // Update existing methods to exclude deleted conversations
  
  async getUserConversations(userId: string) {
    this.logger.log(`📋 Getting user conversations | userId=${userId}`);
    
    try {
      // Get conversations where user is either host or renter (only active conversations)
      const conversations = await this.conversationRepo.find({
        where: [
          { hostId: parseInt(userId, 10) },
          { renterId: parseInt(userId, 10) },
        ],
        relations: ['messages'],
        order: { lastMessageAt: 'DESC' },
      });

      // Get inbox context to enhance with online status (only for active bookings)
      let inboxContext: any = { bookings: [] };
      try {
        inboxContext = await this.getInboxContext(userId);
      } catch (error) {
        this.logger.warn(`⚠️ Could not get inbox context, using conversations only:`, error instanceof Error ? error.message : String(error));
      }
      
      const bookingMap = new Map(inboxContext.map((b: any) => [b.id, b]));

      const enhancedConversations = conversations.map(conv => {
        const bookingInfo = bookingMap.get(conv.bookingId) as any;
        
        // Get the last message from the conversation
        const lastMessage = conv.messages && conv.messages.length > 0 
          ? conv.messages[conv.messages.length - 1] 
          : null;
        
        return {
          bookingId: conv.bookingId,
          // Use conversation data as fallback if booking info is not available (expired bookings)
          hostName: bookingInfo?.hostFullName || conv.hostName || 'Ev Sahibi',
          renterName: bookingInfo?.renterFullName || conv.renterName || 'Kiracı',
          // Store full conversation info for expired bookings
          hostFullName: bookingInfo?.hostFullName || conv.hostName || 'Ev Sahibi',
          renterFullName: bookingInfo?.renterFullName || conv.renterName || 'Kiracı',
          lastMessage: lastMessage ? {
            id: lastMessage.id,
            text: lastMessage.text,
            senderId: lastMessage.senderId,
            createdAt: lastMessage.createdAt.toISOString(),
          } : null,
          lastMessageAt: conv.lastMessageAt,
          onlineUsers: bookingInfo?.onlineUsers || [], // No online status for expired bookings
          userCount: bookingInfo?.userCount || 0,
          // Ensure consistent string user IDs for frontend comparison
          hostId: bookingInfo?.hostId ? String(bookingInfo.hostId) : String(conv.hostId),
          renterId: bookingInfo?.renterId ? String(bookingInfo.renterId) : String(conv.renterId),
          // Add flag to indicate if this is an expired booking
          isExpired: !bookingInfo,
        };
      });

      this.logger.log(`✅ Found ${enhancedConversations.length} conversations for user ${userId} (including expired)`);
      return enhancedConversations;
    } catch (error) {
      this.logger.error(`❌ Failed to get user conversations:`, error instanceof Error ? error.message : String(error));
      throw new InternalServerErrorException('Konuşmalar yüklenirken hata oluştu.');
    }
  }

  // ==================== TYPING INDICATORS ====================

  /**
   * Start typing indicator
   */
  async startTyping(bookingId: string, userId: string): Promise<void> {
    const isInRoom = await this.isUserInRoom(userId, bookingId);
    if (!isInRoom) {
      throw new UnauthorizedException('User not in room');
    }

    const userInfo = await this.getUserInfo(userId);
    
    // The actual typing event is handled by the gateway
    // This method can be used for any additional business logic
    this.logger.log(`⌨️ User ${userInfo.name} started typing in room ${bookingId}`);
  }

  /**
   * Stop typing indicator
   */
  async stopTyping(bookingId: string, userId: string): Promise<void> {
    const userInfo = await this.getUserInfo(userId);
    this.logger.log(`⌨️ User ${userInfo.name} stopped typing in room ${bookingId}`);
  }

  // ==================== MESSAGE READ RECEIPTS ====================

  /**
   * Mark message as read
   */
  async markMessageAsRead(messageId: string, userId: string, bookingId: string): Promise<void> {
    const isInRoom = await this.isUserInRoom(userId, bookingId);
    if (!isInRoom) {
      throw new UnauthorizedException('User not in room');
    }

    try {
      // Update message read status in database
      await this.messageRepo.update(
        { id: messageId },
        { 
          isRead: true,
          readAt: new Date(), 
          readBy: userId 
        }
      );
      
      this.logger.log(`👁️ Message ${messageId} marked as read by user ${userId}`);
      
      // Emit read receipt via WebSocket
      this.chatGateway.emitMessageRead(bookingId, {
        messageId,
        readBy: userId,
        readAt: new Date().toISOString()
      });
    } catch (error) {
      this.logger.error(`❌ Failed to mark message as read:`, error instanceof Error ? error.message : String(error));
      throw new InternalServerErrorException('Failed to mark message as read');
    }
  }

  /**
   * Test method to check if booking service is reachable
   */
  async testBookingServiceConnection(): Promise<boolean> {
    try {
      this.logger.log('🔍 Testing booking service connection...');
      
      const result = await firstValueFrom(
        this.bookingClient.send('booking:check-ownership', {
          bookingId: 'test-booking-id',
          userId: 999,
        })
      );
      
      this.logger.log('✅ Booking service connection successful, result:', result);
      return true;
    } catch (error) {
      this.logger.error('❌ Booking service connection failed:', error instanceof Error ? error.message : String(error));
      return false;
    }
  }

  /**
   * Send a push notification to other participants in a chat room.
   */
  private async sendChatNotification(bookingId: string, senderId: string, senderName: string) {
    this.logger.log(`🔔 Sending chat notification for booking ${bookingId} | sender=${senderName} (${senderId})`);

    try {
      // Get booking participants (renter and host)
      const hasAccess = await this.validateBookingAccessDirect(bookingId, senderId);
      if (!hasAccess) {
        this.logger.warn(`⛔ Sender doesn't have access to booking ${bookingId}`);
        return;
      }

      // Get booking info to find other participant
      const booking = await firstValueFrom(
        this.bookingClient.send('booking:check-ownership', { bookingId, userId: parseInt(senderId) })
      );

      if (!booking) {
        this.logger.warn(`No booking found for ${bookingId}`);
        return;
      }

      // Get booking details to find the other participant
      const bookingDetails = await firstValueFrom(
        this.bookingClient.send('booking:get-by-id', bookingId)
      );

      if (!bookingDetails) {
        this.logger.warn(`No booking details found for ${bookingId}`);
        return;
      }

      // Determine the recipient (the other person in the conversation)
      let recipientId: number;
      if (bookingDetails.renterId === parseInt(senderId)) {
        recipientId = bookingDetails.hostId;
      } else if (bookingDetails.hostId === parseInt(senderId)) {
        recipientId = bookingDetails.renterId;
      } else {
        this.logger.warn(`Sender ${senderId} is not part of booking ${bookingId}`);
        return;
      }

      // Send notification to the other participant
      await firstValueFrom(
        this.notificationClient.send('notification:create', {
          userId: recipientId,
          type: 'chat_message',
          title: 'Yeni Mesaj',
          body: `${senderName} tarafından yeni bir mesajınız var.`,
          data: {
            bookingId,
            senderId: parseInt(senderId),
            senderName,
          },
          priority: 'medium',
        })
      );

      this.logger.log(`✅ Chat notification sent to user ${recipientId} for booking ${bookingId}`);
    } catch (error) {
      this.logger.error(`❌ Failed to send chat notification for booking ${bookingId}:`, error instanceof Error ? error.message : String(error));
      // Don't throw here - we don't want to fail the message send if notification fails
    }
  }

  /**
   * Decrypt archived conversation messages (admin function)
   */
  async decryptArchivedMessages(bookingId: string, adminUserId: string): Promise<{
    success: boolean;
    messages?: any[];
    metadata?: {
      originalMessageCount: number;
      compressionDate: Date;
      encryptionDate?: Date;
      algorithm?: string;
    };
    error?: string;
  }> {
    this.logger.log(`🔓 Decrypting archived messages | bookingId=${bookingId}, adminUserId=${adminUserId}`);

    try {
      // Get the archived conversation
      const conversationArchive = await this.conversationArchiveRepo.findOne({
        where: { bookingId },
      });

      if (!conversationArchive) {
        return {
          success: false,
          error: 'Archived conversation not found'
        };
      }

      if (!conversationArchive.compressedData) {
        return {
          success: false,
          error: 'No archived data found'
        };
      }

      const { compressedData } = conversationArchive;

      // Check if data is encrypted
      if (!compressedData.isEncrypted || !compressedData.encryptionMetadata) {
        // Data is not encrypted, just decompress
        if (!compressedData.messagesArchive) {
          return {
            success: false,
            error: 'No archived data found'
          };
        }
        
        try {
          const decompressedJson = Buffer.from(compressedData.messagesArchive, 'base64').toString('utf8');
          const messages = JSON.parse(decompressedJson);
          
          return {
            success: true,
            messages,
            metadata: {
              originalMessageCount: compressedData.originalMessageCount,
              compressionDate: compressedData.compressionDate,
            }
          };
        } catch (error) {
          this.logger.error('❌ Failed to decompress unencrypted data:', error instanceof Error ? error.message : String(error));
          return {
            success: false,
            error: 'Failed to decompress archived data'
          };
        }
      }

      // Data is encrypted, decrypt it
      const { encryptionMetadata } = compressedData;
      
      // Validate required encryption metadata
      if (!encryptionMetadata.saltForKeyDerivation || !compressedData.messagesArchive) {
        return {
          success: false,
          error: 'Invalid encryption metadata - missing salt or encrypted data'
        };
      }
      
      // Recreate the encryption key using the same method as archiving
      const conversationSecret = process.env.CHAT_ENCRYPTION_SECRET || 'default-secret-change-in-production';
      const salt = Buffer.from(encryptionMetadata.saltForKeyDerivation, 'base64');
      const { key } = EncryptionUtil.deriveKeyFromPassword(
        `${conversationSecret}-${conversationArchive.originalConversationId}`, // Use original conversation ID for key derivation
        salt
      );

      // Decrypt the data (we can safely use ! after null check above)
      const encryptedData = {
        encrypted: compressedData.messagesArchive!,
        iv: encryptionMetadata.iv,
        authTag: encryptionMetadata.authTag,
      };

      const decryptedCompressed = EncryptionUtil.decrypt(encryptedData, key);
      
      // Decompress the decrypted data
      const decompressedJson = Buffer.from(decryptedCompressed, 'base64').toString('utf8');
      const messages = JSON.parse(decompressedJson);

      this.logger.log(`✅ Successfully decrypted ${messages.length} messages | bookingId=${bookingId}`);

      return {
        success: true,
        messages,
        metadata: {
          originalMessageCount: compressedData.originalMessageCount,
          compressionDate: compressedData.compressionDate,
          encryptionDate: encryptionMetadata.encryptionDate,
          algorithm: encryptionMetadata.algorithm,
        }
      };

    } catch (error) {
      this.logger.error('❌ Failed to decrypt archived messages:', error instanceof Error ? error.message : String(error));
      return {
        success: false,
        error: 'Decryption failed: ' + (error instanceof Error ? error.message : String(error))
      };
    }
  }

  /**
   * Get conversation details for admin viewing (including encryption status)
   */
  async getConversationDetails(bookingId: string, adminUserId: string): Promise<{
    success: boolean;
    conversation?: any;
    encryptionStatus?: {
      isEncrypted: boolean;
      algorithm?: string;
      encryptionDate?: Date;
      messageCount?: number;
      compressedSize?: number;
    };
    error?: string;
  }> {
    this.logger.log(`👁️ Admin viewing conversation details | bookingId=${bookingId}, adminUserId=${adminUserId}`);

    try {
      // First check active conversations
      let conversation = await this.conversationRepo.findOne({
        where: { bookingId },
        relations: ['messages'],
      });

      let isArchived = false;
      let conversationArchive: ConversationArchive | null = null;

      // If not found in active, check archive
      if (!conversation) {
        conversationArchive = await this.conversationArchiveRepo.findOne({
          where: { bookingId },
        });
        
        if (!conversationArchive) {
          return {
            success: false,
            error: 'Conversation not found'
          };
        }
        isArchived = true;
      }

      // Prepare conversation info
      let conversationInfo: any;
      let encryptionStatus: any;

      if (isArchived && conversationArchive) {
        // From archive
        conversationInfo = {
          id: conversationArchive.originalConversationId,
          bookingId: conversationArchive.bookingId,
          hostId: conversationArchive.hostId,
          hostName: conversationArchive.hostName,
          hostProfilePhotoUrl: conversationArchive.hostProfilePhotoUrl,
          renterId: conversationArchive.renterId,
          renterName: conversationArchive.renterName,
          renterProfilePhotoUrl: conversationArchive.renterProfilePhotoUrl,
          createdAt: conversationArchive.originalCreatedAt,
          lastMessageAt: conversationArchive.lastMessageAt,
          isArchived: true,
          archivedAt: conversationArchive.archivedAt,
          deletedBy: conversationArchive.deletedBy,
          deletionReason: conversationArchive.deletionReason,
          messageCount: conversationArchive.originalMessageCount,
        };

        encryptionStatus = {
          isEncrypted: conversationArchive.compressedData.isEncrypted,
          algorithm: conversationArchive.compressedData.encryptionMetadata?.algorithm,
          encryptionDate: conversationArchive.compressedData.encryptionMetadata?.encryptionDate,
          messageCount: conversationArchive.originalMessageCount,
          compressedSize: conversationArchive.compressedData.compressedSize,
        };
      } else if (conversation) {
        // From active conversations
        conversationInfo = {
          id: conversation.id,
          bookingId: conversation.bookingId,
          hostId: conversation.hostId,
          hostName: conversation.hostName,
          hostProfilePhotoUrl: conversation.hostProfilePhotoUrl,
          renterId: conversation.renterId,
          renterName: conversation.renterName,
          renterProfilePhotoUrl: conversation.renterProfilePhotoUrl,
          createdAt: conversation.createdAt,
          lastMessageAt: conversation.lastMessageAt,
          isArchived: false,
          messageCount: conversation.messages?.length || 0,
        };

        encryptionStatus = {
          isEncrypted: false, // Active conversations are not encrypted
          messageCount: conversation.messages?.length || 0,
          compressedSize: 0,
        };
      }

      this.logger.log(`✅ Conversation details retrieved | bookingId=${bookingId}, isArchived=${isArchived}, isEncrypted=${encryptionStatus.isEncrypted}`);

      return {
        success: true,
        conversation: conversationInfo,
        encryptionStatus,
      };

    } catch (error) {
      this.logger.error('❌ Failed to get conversation details:', error instanceof Error ? error.message : String(error));
      return {
        success: false,
        error: 'Failed to retrieve conversation details: ' + (error instanceof Error ? error.message : String(error))
      };
    }
  }
}
