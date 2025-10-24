import { ApiClient } from './client';
import {
  Chat,
  Message,
  User,
  PaginatedResponse,
  MessageType,
  MessageStatus,
  Conversation,
  InboxContext,
} from './types';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface CreateChatRequest {
  participantIds: string[];
  initialMessage?: string;
}

export interface SendMessageRequest {
  content: string;
  type: MessageType;
}

export interface SendMessageDto {
  bookingId: string;
  text: string;
}

// New interfaces for enhanced chat features
export interface SendMessageEnhancedDto {
  bookingId: string;
  text: string;
  type?: 'text' | 'image' | 'file';
  metadata?: Record<string, any>;
}

export interface JoinRoomDto {
  bookingId: string;
  userId: string;
  userName: string;
}

export interface RoomInfo {
  bookingId: string;
  userCount: number;
  onlineUsers: string[];
  participants: ConversationParticipant[];
}

export interface ConversationParticipant {
  id: number;
  name: string;
  role: 'host' | 'renter';
  profilePhotoUrl?: string;
}

export interface MessageHistorySync {
  messages: Message[];
  participants: ConversationParticipant[];
  roomInfo: RoomInfo;
}

export interface TypingDto {
  bookingId: string;
}

export interface MarkReadDto {
  messageId: string;
  bookingId: string;
}

export interface UserRoomStatus {
  isInRoom: boolean;
  userId: string;
  bookingId: string;
}

export class ChatService {
  private static instance: ChatService;
  private readonly client: ApiClient;

  private constructor(client: ApiClient) {
    this.client = client;
  }

  public static getInstance(client: ApiClient): ChatService {
    if (!ChatService.instance) {
      ChatService.instance = new ChatService(client);
    }
    return ChatService.instance;
  }

  public async getChats(params?: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<PaginatedResponse<Chat>> {
    const response = await this.client.get<PaginatedResponse<Chat>>('/chats', { params });
    return response;
  }

  public async getChatById(id: string): Promise<Chat> {
    const response = await this.client.get<Chat>(`/chats/${id}`);
    return response;
  }

  public async createChat(data: CreateChatRequest): Promise<Chat> {
    const response = await this.client.post<Chat>('/chats', data);
    return response;
  }

  public async deleteChat(id: string): Promise<void> {
    await this.client.delete(`/chats/${id}`);
  }

  public async getChatMessages(chatId: string, params?: {
    page?: number;
    limit?: number;
    before?: string;
    after?: string;
  }): Promise<PaginatedResponse<Message>> {
    const response = await this.client.get<PaginatedResponse<Message>>(`/chats/${chatId}/messages`, {
      params,
    });
    return response;
  }

  public async sendMessage(data: SendMessageDto): Promise<Message> {
    const response = await this.client.post<Message>('/chat/send', data);
    return response;
  }

  public async updateMessageStatus(chatId: string, messageId: string, status: MessageStatus): Promise<Message> {
    const response = await this.client.patch<Message>(`/chats/${chatId}/messages/${messageId}/status`, {
      status,
    });
    return response;
  }

  public async deleteMessage(chatId: string, messageId: string): Promise<void> {
    await this.client.delete(`/chats/${chatId}/messages/${messageId}`);
  }

  public async markChatAsRead(chatId: string): Promise<Chat> {
    const response = await this.client.post<Chat>(`/chats/${chatId}/read`);
    return response;
  }

  public async getUnreadChats(): Promise<Chat[]> {
    const response = await this.client.get<Chat[]>('/chats/unread');
    return response;
  }

  public async getChatParticipants(chatId: string): Promise<User[]> {
    const response = await this.client.get<User[]>(`/chats/${chatId}/participants`);
    return response;
  }

  public async addChatParticipant(chatId: string, userId: string): Promise<Chat> {
    const response = await this.client.post<Chat>(`/chats/${chatId}/participants`, { userId });
    return response;
  }

  public async removeChatParticipant(chatId: string, userId: string): Promise<Chat> {
    const response = await this.client.delete<Chat>(`/chats/${chatId}/participants/${userId}`);
    return response;
  }

  public async getChatWithUser(userId: string): Promise<Chat | null> {
    const response = await this.client.get<Chat | null>(`/chats/with-user/${userId}`);
    return response;
  }

  public async searchChats(query: string): Promise<Chat[]> {
    const response = await this.client.get<Chat[]>('/chats/search', {
      params: { query },
    });
    return response;
  }

  public async getChatStats(): Promise<{
    totalChats: number;
    unreadChats: number;
    totalMessages: number;
    unreadMessages: number;
  }> {
    const response = await this.client.get('/chats/stats');
    return response as {
      totalChats: number;
      unreadChats: number;
      totalMessages: number;
      unreadMessages: number;
    };
  }

  public async getMessages(bookingId: string): Promise<Message[]> {
    const response = await this.client.get<Message[]>(`/chat/messages/${bookingId}`);
    return response;
  }

  public async getUserConversations(): Promise<Conversation[]> {
    const response = await this.client.get<Conversation[]>('/chat/inbox/conversations');
    return response;
  }

  public async getInboxContext(): Promise<{
    bookings: Array<{
      id: string;
      vehicleTitle?: string;
      startDate: string;
      endDate: string;
      hasConversation: boolean;
      totalPrice?: string;
      status?: string;
      vehiclePlate?: string;
      hostFullName?: string;
      renterFullName?: string;
      hostProfilePhotoUrl?: string;
      renterProfilePhotoUrl?: string;
      hostId?: number;
      renterId?: number;
      vehicleId?: number;
      onlineUsers?: string[];
      userCount?: number;
    }>;
  }> {
    const response = await this.client.get<Array<{
      id: string;
      vehicleTitle?: string;
      startDate: string;
      endDate: string;
      hasConversation: boolean;
      totalPrice?: string;
      status?: string;
      vehiclePlate?: string;
      hostFullName?: string;
      renterFullName?: string;
      hostProfilePhotoUrl?: string;
      renterProfilePhotoUrl?: string;
      hostId?: number;
      renterId?: number;
      vehicleId?: number;
      onlineUsers?: string[];
      userCount?: number;
    }>>('/chat/inbox/context');
    
    // Handle both possible response formats
    if (Array.isArray(response)) {
      return { bookings: response };
    } else if (response && typeof response === 'object' && 'bookings' in response) {
      return response as { bookings: Array<{
        id: string;
        vehicleTitle?: string;
        startDate: string;
        endDate: string;
        hasConversation: boolean;
        totalPrice?: string;
        status?: string;
        vehiclePlate?: string;
        hostFullName?: string;
        renterFullName?: string;
        hostProfilePhotoUrl?: string;
        renterProfilePhotoUrl?: string;
        hostId?: number;
        renterId?: number;
        vehicleId?: number;
        onlineUsers?: string[];
        userCount?: number;
      }> };
    } else {
      return { bookings: [] };
    }
  }

  public async getConversationByBookingId(bookingId: string): Promise<Conversation & { currentUserId: string }> {
    const response = await this.client.get<Conversation & { currentUserId: string }>(`/chat/conversation/${bookingId}`);
    return response;
  }

  public async joinRoom(bookingId: string): Promise<JoinRoomDto> {
    const requestBody = { bookingId };
    
    const response = await this.client.post<JoinRoomDto>('/chat/room/join', requestBody);
    return response;
  }

  public async joinRoomSoft(bookingId: string): Promise<JoinRoomDto> {
    const requestBody = { bookingId };
    
    const response = await this.client.post<JoinRoomDto>('/chat/room/join-soft', requestBody);
    return response;
  }

  private async getCurrentUserInfo(): Promise<{ id: number; firstName: string; lastName: string; email: string }> {
    // Try to get user info from AsyncStorage first
    try {
      const userData = await AsyncStorage.getItem('@routme/user');
      if (userData) {
        const user = JSON.parse(userData);
        return {
          id: user.id,
          firstName: user.firstName || '',
          lastName: user.lastName || '',
          email: user.email || ''
        };
      }
    } catch (error) {
      console.error('Failed to get user from storage:', error);
    }
    
    // Fallback to default values
    return {
      id: 0,
      firstName: '',
      lastName: '',
      email: ''
    };
  }

  public async leaveRoom(bookingId: string): Promise<void> {
    await this.client.delete('/chat/room/leave', { data: { bookingId } });
  }

  public async getRoomInfo(bookingId: string): Promise<RoomInfo> {
    const response = await this.client.get<RoomInfo>(`/chat/room/${bookingId}/info`);
    return response;
  }

  public async getRoomParticipants(bookingId: string): Promise<ConversationParticipant[]> {
    const response = await this.client.get<ConversationParticipant[]>(`/chat/room/${bookingId}/participants`);
    return response;
  }

  public async syncMessageHistory(bookingId: string): Promise<MessageHistorySync> {
    const response = await this.client.get<MessageHistorySync>(`/chat/room/${bookingId}/sync`);
    return response;
  }

  public async checkUserInRoom(bookingId: string): Promise<UserRoomStatus> {
    const response = await this.client.get<UserRoomStatus>(`/chat/room/${bookingId}/user-status`);
    return response;
  }

  public async startTyping(bookingId: string): Promise<void> {
    await this.client.post('/chat/typing/start', { bookingId });
  }

  public async stopTyping(bookingId: string): Promise<void> {
    await this.client.post('/chat/typing/stop', { bookingId });
  }

  public async markMessageAsRead(messageId: string, bookingId: string): Promise<void> {
    await this.client.post('/chat/message/read', { messageId, bookingId });
  }

  public async sendMessageEnhanced(data: SendMessageEnhancedDto): Promise<Message> {
    const response = await this.client.post<Message>('/chat/send-enhanced', data);
    return response;
  }

  public async isUserOnlineInBooking(bookingId: string, userId: string): Promise<boolean> {
    try {
      const roomInfo = await this.getRoomInfo(bookingId);
      return roomInfo.onlineUsers.includes(String(userId));
    } catch (error) {
      return false;
    }
  }

  public async getOnlineUserCount(bookingId: string): Promise<number> {
    try {
      const roomInfo = await this.getRoomInfo(bookingId);
      return roomInfo.userCount;
    } catch (error) {
      return 0;
    }
  }

  public async getOnlineUsers(bookingId: string): Promise<string[]> {
    try {
      const roomInfo = await this.getRoomInfo(bookingId);
      return roomInfo.onlineUsers;
    } catch (error) {
      return [];
    }
  }

  public async getConversationParticipants(bookingId: string): Promise<ConversationParticipant[]> {
    try {
      return await this.getRoomParticipants(bookingId);
    } catch (error) {
      return [];
    }
  }

  public async sendMessageWithAutoJoin(data: SendMessageEnhancedDto): Promise<Message> {
    try {
      // Use the new backend endpoint that handles auto-join internally
      const response = await this.client.post<Message>('/chat/send-with-autojoin', data);
      return response;
    } catch (error) {
      throw error;
    }
  }

  public async getCompleteConversationData(bookingId: string): Promise<{
    conversation: Conversation & { currentUserId: string };
    messages: Message[];
    participants: ConversationParticipant[];
    roomInfo: RoomInfo;
    isUserInRoom: boolean;
  }> {
    try {
      const [conversation, messages, participants, roomInfo, userStatus] = await Promise.all([
        this.getConversationByBookingId(bookingId),
        this.getMessages(bookingId),
        this.getConversationParticipants(bookingId),
        this.getRoomInfo(bookingId),
        this.checkUserInRoom(bookingId),
      ]);

      return {
        conversation,
        messages,
        participants,
        roomInfo,
        isUserInRoom: userStatus.isInRoom,
      };
    } catch (error) {
      throw error;
    }
  }

  // ==================== CONVERSATION DELETION ====================

  /**
   * Delete a conversation
   */
  public async deleteConversation(bookingId: string, reason?: string): Promise<{ success: boolean; message: string }> {
    try {
      const response = await this.client.post<{ success: boolean; message: string }>('/chat/conversation/delete', {
        bookingId,
        reason
      });
      return response;
    } catch (error) {
      console.error('Error deleting conversation:', error);
      throw new Error('Konuşma silinirken hata oluştu');
    }
  }
} 