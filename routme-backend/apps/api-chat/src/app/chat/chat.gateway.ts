import {
    WebSocketGateway,
    WebSocketServer,
    SubscribeMessage,
    ConnectedSocket,
    MessageBody,
    OnGatewayConnection,
    OnGatewayDisconnect,
    OnGatewayInit,
  } from '@nestjs/websockets';
  import { Server, Socket } from 'socket.io';
  import { Injectable, Logger } from '@nestjs/common';
  import { WsException } from '@nestjs/websockets';
  import { IsString, IsNotEmpty, IsOptional, IsObject } from 'class-validator';
  import { JwtService } from '@nestjs/jwt';
  import { ConfigService } from '@nestjs/config';
  
  // Constants for event names
  export const CHAT_EVENTS = {
    JOIN_ROOM: 'joinRoom',
    LEAVE_ROOM: 'leaveRoom',
    NEW_MESSAGE: 'newMessage',
    TYPING_START: 'typingStart',
    TYPING_STOP: 'typingStop',
    USER_JOINED: 'userJoined',
    USER_LEFT: 'userLeft',
    MESSAGE_READ: 'messageRead',
  } as const;
  
  // Interfaces for type safety
  export interface ChatMessage {
    id: string;
    bookingId: string;
    senderId: string;
    senderName: string;
    content: string;
    timestamp: Date;
    type?: 'text' | 'image' | 'file';
    metadata?: Record<string, any>;
  }
  
  export interface TypingEvent {
    bookingId: string;
    userId: string;
    userName: string;
    isTyping: boolean;
  }
  
  export interface JoinRoomDto {
    bookingId: string;
    userId: string;
    userName: string;
  }
  
  export interface SendMessageDto {
    bookingId: string;
    content: string;
    type?: 'text' | 'image' | 'file';
    metadata?: Record<string, any>;
  }
  
  // Validation DTOs
  export class JoinRoomDtoClass {
    @IsString()
    @IsNotEmpty()
    bookingId!: string;
  
    @IsString()
    @IsNotEmpty()
    userId!: string;
  
    @IsString()
    @IsNotEmpty()
    userName!: string;
  }
  
  export class SendMessageDtoClass {
    @IsString()
    @IsNotEmpty()
    bookingId!: string;
  
    @IsString()
    @IsNotEmpty()
    content!: string;
  
    @IsOptional()
    @IsString()
    type?: 'text' | 'image' | 'file';
  
    @IsOptional()
    @IsObject()
    metadata?: Record<string, any>;
  }
  
  @WebSocketGateway({
    cors: {
      origin: [
        process.env.FRONTEND_URL || 'http://localhost:3000',
        'http://192.168.1.151:3000',
        'http://192.168.1.151:8081', // Expo development server
        'http://localhost:8081', // Expo development server
        'exp://192.168.1.151:8081', // Expo development server
        'exp://localhost:8081', // Expo development server
      ],
      credentials: true,
    },
    namespace: '/chat',
  })
  @Injectable()
  export class ChatGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer()
    server!: Server;
  
    private readonly logger = new Logger(ChatGateway.name);
    
    constructor(
      private readonly jwtService: JwtService,
      private readonly configService: ConfigService,
    ) {}
    
    // Track users and their rooms
    private userRooms = new Map<string, Set<string>>(); // userId -> Set<bookingId>
    private roomUsers = new Map<string, Set<string>>(); // bookingId -> Set<userId>
    private userSockets = new Map<string, Socket[]>(); // userId -> Socket[] (multi-device support)
    private typingUsers = new Map<string, Set<string>>(); // bookingId -> Set<userId>
    
    // Rate limiting for WebSocket events
    private eventCounters = new Map<string, { count: number; resetTime: number }>(); // userId -> { count, resetTime }
    private readonly RATE_LIMIT = 50; // Max events per minute
    private readonly RATE_LIMIT_WINDOW = 60000; // 1 minute in milliseconds
  
    // Helper method to normalize user IDs to strings
    private normalizeUserId(userId: string | number): string {
      return String(userId);
    }
  
    afterInit(server: Server) {
      this.logger.log('Chat Gateway initialized');
      
      // Add error handler for the server
      server.on('error', (error) => {
        this.logger.error('❌ WebSocket server error:', error);
      });
      
      // Add connection error handler
      server.on('connection_error', (error) => {
        this.logger.error('❌ WebSocket connection error:', error);
      });
    }
  
    handleConnection(client: Socket) {
      try {
        this.logger.log(`🔌 New connection attempt from: ${client.handshake.address}`);
        this.logger.log(`🔌 Connection headers:`, client.handshake.headers);
        this.logger.log(`🔌 Auth data:`, client.handshake.auth);
        this.logger.log(`🔌 Query params:`, client.handshake.query);
        
        // Extract JWT token from cookies (httpOnly cookies are automatically sent)
        const cookies = client.handshake.headers.cookie;
        let token = null;
        
        if (cookies) {
          this.logger.log(`🍪 Raw cookies: ${cookies}`);
          const cookieMatch = cookies.match(/access_token=([^;]+)/);
          if (cookieMatch) {
            token = cookieMatch[1];
            this.logger.log(`✅ Token extracted from cookies: ${token.substring(0, 20)}...`);
          }
        }
        
        // Fallback to auth data if no cookie token (for mobile apps)
        if (!token && client.handshake.auth.token) {
          token = client.handshake.auth.token;
          this.logger.log(`✅ Token extracted from auth data: ${token.substring(0, 20)}...`);
        }
        
        if (!token) {
          this.logger.warn(`❌ Connection attempt without JWT token: ${client.id}`);
          client.disconnect();
          return;
        }
        
        // Verify JWT token
        let payload;
        try {
          const jwtSecret = this.configService.get<string>('JWT_SECRET');
          if (!jwtSecret) {
            throw new Error('JWT_SECRET not configured');
          }
          
          payload = this.jwtService.verify(token, { secret: jwtSecret });
          this.logger.log(`🔍 JWT payload verified:`, payload);
        } catch (error) {
          this.logger.error(`❌ JWT verification failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
          client.disconnect();
          return;
        }
        
        // Extract user info from JWT payload
        const userId = payload.sub?.toString();
        const userName = payload.email || 'Unknown User';
        
        if (!userId) {
          this.logger.warn(`❌ JWT payload missing user ID: ${client.id}`);
          client.disconnect();
          return;
        }
  
        this.logger.log(`🔌 Extracted user info from JWT:`, { userId, userName });
  
        // Normalize user ID to string for consistent tracking
        const normalizedUserId = this.normalizeUserId(userId);
  
        // Store user socket mapping (multi-device support)
        if (!this.userSockets.has(normalizedUserId)) {
          this.userSockets.set(normalizedUserId, []);
        }
        this.userSockets.get(normalizedUserId)!.push(client);
        
        // Store user info in socket for later use
        (client as any).userId = normalizedUserId;
        (client as any).userName = userName;
        
        this.userRooms.set(normalizedUserId, new Set());
  
        this.logger.log(`✅ User connected successfully: ${userName} (${normalizedUserId})`);
        
        // Emit user online status to all rooms they're in
        this.emitUserPresence(normalizedUserId, userName, true);
      } catch (error) {
        this.logger.error(`❌ Error handling connection: ${error instanceof Error ? error.message : 'Unknown error'}`);
        this.logger.error(`❌ Error stack:`, error instanceof Error ? error.stack : 'No stack trace');
        client.disconnect();
      }
    }
  
    handleDisconnect(client: Socket) {
      try {
        const userId = this.getUserIdFromSocket(client);
        if (!userId) return;
  
        const userName = this.getUserNameFromSocket(client);
        const userRooms = this.userRooms.get(userId) || new Set();
  
        // Remove user from all rooms
        userRooms.forEach(bookingId => {
          this.removeUserFromRoom(userId, bookingId);
        });
  
        // Clean up user data (multi-device support)
        const sockets = this.userSockets.get(userId) || [];
        const updatedSockets = sockets.filter(socket => socket.id !== client.id);
        
        if (updatedSockets.length === 0) {
          // No more sockets for this user, clean up completely
          this.userSockets.delete(userId);
          this.userRooms.delete(userId);
        } else {
          // Update with remaining sockets
          this.userSockets.set(userId, updatedSockets);
        }
  
        this.logger.log(`User disconnected: ${userName} (${userId})`);
        
        // Emit user offline status only if no more sockets for this user
        if (updatedSockets.length === 0 && userName) {
          this.emitUserPresence(userId, userName, false);
        }
      } catch (error) {
        this.logger.error(`Error handling disconnection: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
  
    @SubscribeMessage(CHAT_EVENTS.JOIN_ROOM)
    async handleJoinRoom(
      @MessageBody() data: JoinRoomDto,
      @ConnectedSocket() client: Socket,
    ) {
      try {
        // Validate input
        const joinRoomDto = new JoinRoomDtoClass();
        Object.assign(joinRoomDto, data);
        
        // Basic validation
        if (!joinRoomDto.bookingId || !joinRoomDto.userId || !joinRoomDto.userName) {
          throw new WsException('Invalid join room data');
        }
  
        const { bookingId, userId, userName } = joinRoomDto;
  
        // Normalize user ID to string for consistent tracking
        const normalizedUserId = this.normalizeUserId(userId);
  
        // Add user to room
        this.addUserToRoom(normalizedUserId, bookingId);
        client.join(bookingId);
  
        // Emit user joined event to room
        this.server.to(bookingId).emit(CHAT_EVENTS.USER_JOINED, {
          userId: normalizedUserId,
          userName,
          bookingId,
          timestamp: new Date(),
        });
  
        this.logger.log(`User ${userName} joined room: ${bookingId}`);
  
        // Send current room users to the joining user
        const roomUsers = this.getRoomUsers(bookingId);
        client.emit('roomUsers', roomUsers);
  
      } catch (error) {
        this.logger.error(`Error joining room: ${error instanceof Error ? error.message : 'Unknown error'}`);
        client.emit('error', { message: 'Failed to join room' });
      }
    }
  
    @SubscribeMessage(CHAT_EVENTS.LEAVE_ROOM)
    async handleLeaveRoom(
      @MessageBody() data: { bookingId: string },
      @ConnectedSocket() client: Socket,
    ) {
      try {
        const userId = this.getUserIdFromSocket(client);
        if (!userId) {
          throw new WsException('User not authenticated');
        }
  
        const { bookingId } = data;
        if (!bookingId) {
          throw new WsException('Booking ID is required');
        }
  
        // Remove user from room
        this.removeUserFromRoom(userId, bookingId);
        client.leave(bookingId);
  
        // Emit user left event to room
        this.server.to(bookingId).emit(CHAT_EVENTS.USER_LEFT, {
          userId,
          bookingId,
          timestamp: new Date(),
        });
  
        this.logger.log(`User ${userId} left room: ${bookingId}`);
  
      } catch (error) {
        this.logger.error(`Error leaving room: ${error instanceof Error ? error.message : 'Unknown error'}`);
        client.emit('error', { message: 'Failed to leave room' });
      }
    }
  
    @SubscribeMessage(CHAT_EVENTS.NEW_MESSAGE)
    async handleNewMessage(
      @MessageBody() data: SendMessageDto,
      @ConnectedSocket() client: Socket,
    ) {
      try {
        // Validate input
        const sendMessageDto = new SendMessageDtoClass();
        Object.assign(sendMessageDto, data);
  
        if (!sendMessageDto.bookingId || !sendMessageDto.content) {
          throw new WsException('Invalid message data');
        }
  
        const userId = this.getUserIdFromSocket(client);
        const userName = this.getUserNameFromSocket(client);
  
        if (!userId || !userName) {
          throw new WsException('User not authenticated');
        }
  
        // Check rate limit
        if (!this.checkRateLimit(userId)) {
          throw new WsException('Rate limit exceeded. Please wait before sending more messages.');
        }
  
        // Check if user is in the room
        const userRooms = this.userRooms.get(userId) || new Set();
        if (!userRooms.has(sendMessageDto.bookingId)) {
          throw new WsException('User not in room');
        }
  
        // Create message object for WebSocket emission (without persistence)
        const message: ChatMessage = {
          id: `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          bookingId: sendMessageDto.bookingId,
          senderId: userId,
          senderName: userName,
          content: sendMessageDto.content,
          timestamp: new Date(),
          type: sendMessageDto.type || 'text',
          metadata: sendMessageDto.metadata,
        };
  
        // Emit message to room
        this.emitNewMessage(sendMessageDto.bookingId, message);
  
        // Stop typing indicator
        this.handleTypingStop(sendMessageDto.bookingId, userId, userName);
  
        this.logger.log(`Message emitted in room ${sendMessageDto.bookingId} by ${userName} (persistence handled by ChatService)`);
  
      } catch (error) {
        this.logger.error(`Error sending message: ${error instanceof Error ? error.message : 'Unknown error'}`);
        client.emit('error', { message: 'Failed to send message' });
      }
    }
  
    @SubscribeMessage(CHAT_EVENTS.TYPING_START)
    handleTypingStart(
      @MessageBody() data: { bookingId: string },
      @ConnectedSocket() client: Socket,
    ) {
      try {
        const userId = this.getUserIdFromSocket(client);
        const userName = this.getUserNameFromSocket(client);
  
        if (!userId || !userName) return;
  
        const { bookingId } = data;
        if (!bookingId) return;
  
        // Add user to typing list
        if (!this.typingUsers.has(bookingId)) {
          this.typingUsers.set(bookingId, new Set());
        }
        this.typingUsers.get(bookingId)!.add(userId);
  
        // Emit typing event
        this.server.to(bookingId).emit(CHAT_EVENTS.TYPING_START, {
          bookingId,
          userId,
          userName,
          isTyping: true,
        });
  
      } catch (error) {
        this.logger.error(`Error handling typing start: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
  
    @SubscribeMessage(CHAT_EVENTS.TYPING_STOP)
    handleTypingStopEvent(
      @MessageBody() data: { bookingId: string },
      @ConnectedSocket() client: Socket,
    ) {
      try {
        const userId = this.getUserIdFromSocket(client);
        const userName = this.getUserNameFromSocket(client);
  
        if (!userId || !userName) return;
  
        const { bookingId } = data;
        if (!bookingId) return;
  
        this.handleTypingStop(bookingId, userId, userName);
  
      } catch (error) {
        this.logger.error(`Error handling typing stop: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
  
    @SubscribeMessage(CHAT_EVENTS.MESSAGE_READ)
    handleMessageRead(
      @MessageBody() data: { bookingId: string; messageId: string },
      @ConnectedSocket() client: Socket,
    ) {
      try {
        const userId = this.getUserIdFromSocket(client);
        const { bookingId, messageId } = data;
  
        if (!userId || !bookingId || !messageId) return;
  
        // Emit read receipt
        this.server.to(bookingId).emit('messageRead', {
          messageId,
          readBy: userId,
          timestamp: new Date(),
        });
  
      } catch (error) {
        this.logger.error(`Error handling message read: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
  
    // Public methods for external use
    emitNewMessage(bookingId: string, message: ChatMessage) {
      this.server.to(bookingId).emit(CHAT_EVENTS.NEW_MESSAGE, message);
    }
  
    emitMessageRead(bookingId: string, readData: { messageId: string; readBy: string; readAt: string }) {
      this.server.to(bookingId).emit(CHAT_EVENTS.MESSAGE_READ, readData);
    }
  
    addUserToRoom(userId: string, bookingId: string) {
      // Normalize user ID to string for consistent tracking
      const normalizedUserId = this.normalizeUserId(userId);
      
      this.logger.log(`🚪 Adding user to room | userId=${normalizedUserId}, bookingId=${bookingId}`);
      
      // Add user to room tracking
      if (!this.userRooms.has(normalizedUserId)) {
        this.userRooms.set(normalizedUserId, new Set());
      }
      this.userRooms.get(normalizedUserId)!.add(bookingId);
  
      // Add room to user tracking
      if (!this.roomUsers.has(bookingId)) {
        this.roomUsers.set(bookingId, new Set());
      }
      this.roomUsers.get(bookingId)!.add(normalizedUserId);
      
      this.logger.log(`✅ User added to room | userId=${normalizedUserId}, bookingId=${bookingId}`);
      this.logger.log(`🔍 Current room users for ${bookingId}:`, Array.from(this.roomUsers.get(bookingId) || []));
      this.logger.log(`🔍 Current user rooms for ${normalizedUserId}:`, Array.from(this.userRooms.get(normalizedUserId) || []));
    }
  
    removeUserFromRoom(userId: string, bookingId: string) {
      // Normalize user ID to string for consistent tracking
      const normalizedUserId = this.normalizeUserId(userId);
      
      // Remove user from room tracking
      const userRooms = this.userRooms.get(normalizedUserId);
      if (userRooms) {
        userRooms.delete(bookingId);
        if (userRooms.size === 0) {
          this.userRooms.delete(normalizedUserId);
        }
      }
  
      // Remove room from user tracking
      const roomUsers = this.roomUsers.get(bookingId);
      if (roomUsers) {
        roomUsers.delete(normalizedUserId);
        if (roomUsers.size === 0) {
          this.roomUsers.delete(bookingId);
        }
      }
  
      // Remove from typing users
      const typingUsers = this.typingUsers.get(bookingId);
      if (typingUsers) {
        typingUsers.delete(normalizedUserId);
        if (typingUsers.size === 0) {
          this.typingUsers.delete(bookingId);
        }
      }
    }
  
    private handleTypingStop(bookingId: string, userId: string, userName: string) {
      const typingUsers = this.typingUsers.get(bookingId);
      if (typingUsers && typingUsers.has(userId)) {
        typingUsers.delete(userId);
        
        this.server.to(bookingId).emit(CHAT_EVENTS.TYPING_STOP, {
          bookingId,
          userId,
          userName,
          isTyping: false,
        });
      }
    }
  
    private emitUserPresence(userId: string, userName: string, isOnline: boolean) {
      const userRooms = this.userRooms.get(userId) || new Set();
      this.logger.log(`📡 Emitting user presence | userId=${userId}, userName=${userName}, isOnline=${isOnline}, rooms=${Array.from(userRooms)}`);
      
      userRooms.forEach(bookingId => {
        this.server.to(bookingId).emit('userPresence', {
          userId,
          userName,
          isOnline,
          timestamp: new Date(),
        });
        this.logger.log(`📡 User presence emitted to room ${bookingId} | userId=${userId}, isOnline=${isOnline}`);
      });
    }
  
    private getUserIdFromSocket(client: Socket): string | null {
      return (client as any).userId || null;
    }
  
    private getUserNameFromSocket(client: Socket): string | null {
      return (client as any).userName || null;
    }
  
    private getRoomUsers(bookingId: string): string[] {
      return Array.from(this.roomUsers.get(bookingId) || []);
    }
  
    // Utility methods for external access
    getRoomUserCount(bookingId: string): number {
      const count = this.roomUsers.get(bookingId)?.size || 0;
      this.logger.log(`🔍 Room user count for ${bookingId}: ${count}`);
      return count;
    }
  
    getRoomUsersList(bookingId: string): string[] {
      const users = this.getRoomUsers(bookingId);
      this.logger.log(`🔍 Room users for ${bookingId}:`, users);
      return users;
    }
  
    isUserInRoom(userId: string, bookingId: string): boolean {
      // Normalize user ID to string for consistent tracking
      const normalizedUserId = this.normalizeUserId(userId);
      const isInRoom = this.userRooms.get(normalizedUserId)?.has(bookingId) || false;
      this.logger.log(`🔍 Gateway room check | userId=${normalizedUserId}, bookingId=${bookingId}, isInRoom=${isInRoom}`);
      this.logger.log(`🔍 Current user rooms:`, Array.from(this.userRooms.get(normalizedUserId) || []));
      this.logger.log(`🔍 Current room users:`, Array.from(this.roomUsers.get(bookingId) || []));
      return isInRoom;
    }
  
    // Rate limiting check method
    private checkRateLimit(userId: string): boolean {
      const now = Date.now();
      const userCounter = this.eventCounters.get(userId);
      
      if (!userCounter || now > userCounter.resetTime) {
        // Reset counter
        this.eventCounters.set(userId, { count: 1, resetTime: now + this.RATE_LIMIT_WINDOW });
        return true;
      }
      
      if (userCounter.count >= this.RATE_LIMIT) {
        this.logger.warn(`🚫 Rate limit exceeded for user ${userId}`);
        return false;
      }
      
      // Increment counter
      userCounter.count++;
      return true;
    }
  }