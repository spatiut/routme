import { Body, Controller, Get, Param, Post, Req, UseGuards, Delete, BadRequestException, Query } from '@nestjs/common';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../../lib/jwt/jwt-auth.guard';
import { SendMessageDto } from '../../lib/dto/send-message.dto';
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { Throttle } from '@nestjs/throttler';

// DTOs for new endpoints
class JoinRoomDto {
  @IsString()
  @IsNotEmpty()
  bookingId!: string;
}

class SendMessageEnhancedDto {
  @IsString()
  @IsNotEmpty()
  bookingId!: string;

  @IsString()
  @IsNotEmpty()
  text!: string;

  type?: 'text' | 'image' | 'file';
  metadata?: Record<string, any>;
}

class TypingDto {
  @IsString()
  @IsNotEmpty()
  bookingId!: string;
}

class MarkReadDto {
  @IsString()
  @IsNotEmpty()
  messageId!: string;

  @IsString()
  @IsNotEmpty()
  bookingId!: string;
}

class DeleteConversationDto {
  @IsString()
  @IsNotEmpty()
  bookingId!: string;

  @IsString()
  @IsOptional()
  reason?: string;
}

@Controller('chat')
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
  ) {}

  // ==================== MESSAGE ENDPOINTS ====================

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } }) // 10 messages per minute
  @Post('send')
  async sendMessage(@Req() req: any, @Body() dto: SendMessageDto) {
    return this.chatService.sendMessage({
      bookingId: dto.bookingId,
      senderId: req.user.sub,
      text: dto.text,
    });
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } }) // 10 messages per minute
  @Post('send-enhanced')
  async sendMessageEnhanced(@Req() req: any, @Body() dto: SendMessageEnhancedDto) {
    return this.chatService.sendMessage({
      bookingId: dto.bookingId,
      senderId: req.user.sub,
      text: dto.text,
      type: dto.type,
      metadata: dto.metadata,
    });
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } }) // 10 messages per minute
  @Post('send-with-autojoin')
  async sendMessageWithAutoJoin(@Req() req: any, @Body() dto: SendMessageEnhancedDto) {
    return this.chatService.sendMessage({
      bookingId: dto.bookingId,
      senderId: req.user.sub,
      text: dto.text,
      type: dto.type,
      metadata: dto.metadata,
    });
  }

  @UseGuards(JwtAuthGuard)
  @Get('messages/:bookingId')
  getMessages(@Param('bookingId') bookingId: string) {
    return this.chatService.getMessages(bookingId);
  }

  // ==================== ROOM MANAGEMENT ENDPOINTS ====================

  @UseGuards(JwtAuthGuard)
  @Post('room/join')
  async joinRoom(@Req() req: any, @Body() dto: JoinRoomDto) {
    // Validate bookingId is provided
    if (!dto.bookingId || dto.bookingId === 'undefined') {
      throw new BadRequestException('bookingId is required in request body');
    }
    
    try {
      const result = await this.chatService.joinRoom(dto.bookingId, req.user.sub.toString());
      return result;
    } catch (error) {
      throw error;
    }
  }

  @UseGuards(JwtAuthGuard)
  @Post('room/join-soft')
  async joinRoomSoft(@Req() req: any, @Body() dto: JoinRoomDto) {
    // Validate bookingId is provided
    if (!dto.bookingId || dto.bookingId === 'undefined') {
      throw new BadRequestException('bookingId is required in request body');
    }
    
    try {
      const result = await this.chatService.joinRoomSoft(dto.bookingId, req.user.sub.toString());
      return result;
    } catch (error) {
      throw error;
    }
  }

  @UseGuards(JwtAuthGuard)
  @Delete('room/leave')
  async leaveRoom(@Req() req: any, @Body() dto: JoinRoomDto) {
    return this.chatService.leaveRoom(dto.bookingId, req.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Get('room/:bookingId/info')
  async getRoomInfo(@Param('bookingId') bookingId: string, @Req() req: any) {
    return this.chatService.getRoomInfo(bookingId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('room/:bookingId/participants')
  async getRoomParticipants(@Param('bookingId') bookingId: string) {
    return this.chatService.getConversationParticipants(bookingId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('room/:bookingId/sync')
  async syncMessageHistory(@Param('bookingId') bookingId: string, @Req() req: any) {
    return this.chatService.syncMessageHistory(bookingId, req.user.sub);
  }

  // ==================== TYPING INDICATORS ====================

  @UseGuards(JwtAuthGuard)
  @Post('typing/start')
  async startTyping(@Req() req: any, @Body() dto: TypingDto) {
    return this.chatService.startTyping(dto.bookingId, req.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Post('typing/stop')
  async stopTyping(@Req() req: any, @Body() dto: TypingDto) {
    return this.chatService.stopTyping(dto.bookingId, req.user.sub);
  }

  // ==================== READ RECEIPTS ====================

  @UseGuards(JwtAuthGuard)
  @Post('message/read')
  async markMessageAsRead(@Req() req: any, @Body() dto: MarkReadDto) {
    return this.chatService.markMessageAsRead(dto.messageId, req.user.sub, dto.bookingId);
  }

  // ==================== CONVERSATION ENDPOINTS ====================

  @UseGuards(JwtAuthGuard)
  @Get('conversation/:bookingId')
  async getConversationByBookingId(
    @Param('bookingId') bookingId: string,
    @Req() req: any
  ) {
    const conversation = await this.chatService.getConversationForFrontend(bookingId, req.user.sub);
  
    return {
      ...conversation,
      currentUserId: req.user.sub,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Get('inbox/context')
  async getInboxContext(@Req() req: any) {
    return this.chatService.getInboxContext(req.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Get('inbox/conversations')
  async getUserConversations(@Req() req: any) {
    return this.chatService.getUserConversations(req.user.sub);
  }

  // ==================== CONVERSATION DELETION ENDPOINTS ====================

  @UseGuards(JwtAuthGuard)
  @Delete('conversation/:bookingId')
  async deleteConversation(
    @Param('bookingId') bookingId: string,
    @Query('reason') reason: string,
    @Req() req: any
  ) {
    return this.chatService.deleteConversation(bookingId, req.user.sub, reason);
  }

  @UseGuards(JwtAuthGuard)
  @Post('conversation/delete')
  async deleteConversationPost(@Req() req: any, @Body() dto: DeleteConversationDto) {
    return this.chatService.deleteConversation(dto.bookingId, req.user.sub, dto.reason);
  }

  // Admin endpoints for managing archived conversations
  @UseGuards(JwtAuthGuard)
  @Get('admin/archived')
  async getArchivedConversations(
    @Query('limit') limit: string = '50',
    @Query('offset') offset: string = '0',
    @Req() req: any
  ) {
    // Note: In production, add admin role check here
    const limitNum = parseInt(limit, 10) || 50;
    const offsetNum = parseInt(offset, 10) || 0;
    return this.chatService.getArchivedConversations(limitNum, offsetNum);
  }

  @UseGuards(JwtAuthGuard)
  @Post('admin/restore/:bookingId')
  async restoreConversation(
    @Param('bookingId') bookingId: string,
    @Req() req: any
  ) {
    // Note: In production, add admin role check here
    return this.chatService.restoreConversation(bookingId, req.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Delete('admin/cleanup')
  async cleanupOldArchives(
    @Query('days') days: string = '365',
    @Req() req: any
  ) {
    // Note: In production, add admin role check here
    const daysNum = parseInt(days, 10) || 365;
    return this.chatService.cleanupOldArchivedConversations(daysNum);
  }

  // ==================== UTILITY ENDPOINTS ====================

  @UseGuards(JwtAuthGuard)
  @Get('room/:bookingId/user-status')
  async checkUserInRoom(@Param('bookingId') bookingId: string, @Req() req: any) {
    const isInRoom = await this.chatService.isUserInRoom(req.user.sub, bookingId);
    return { isInRoom, userId: req.user.sub, bookingId };
  }

  @UseGuards(JwtAuthGuard)
  @Get('test/booking-connection')
  async testBookingConnection() {
    const isConnected = await this.chatService.testBookingServiceConnection();
    return { isConnected };
  }

  // Debug endpoint - uncomment for production
  // @UseGuards(JwtAuthGuard)
  // @Get('debug/online-users/:bookingId')
  // async getOnlineUsersDebug(@Param('bookingId') bookingId: string) {
  //   const roomInfo = await this.chatService.getRoomInfo(bookingId);
  //   return {
  //     bookingId,
  //     onlineUsers: roomInfo.onlineUsers,
  //     userCount: roomInfo.userCount,
  //     participants: roomInfo.participants,
  //     timestamp: new Date().toISOString()
  //   };
  // }

  // Development debug endpoint - remove in production
  @UseGuards(JwtAuthGuard)
  @Get('debug/online-users/:bookingId')
  async getOnlineUsersDebug(@Param('bookingId') bookingId: string) {
    const roomInfo = await this.chatService.getRoomInfo(bookingId);
    return {
      bookingId,
      onlineUsers: roomInfo.onlineUsers,
      userCount: roomInfo.userCount,
      participants: roomInfo.participants,
      timestamp: new Date().toISOString()
    };
  }
}