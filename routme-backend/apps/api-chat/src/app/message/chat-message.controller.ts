import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ChatService } from '../chat/chat.service';

@Controller()
export class ChatMessageController {
  constructor(private readonly chatService: ChatService) {}

  @MessagePattern('chat:get-conversation-details')
  async getConversationDetails(@Payload() data: { bookingId: string; adminUserId: string }) {
    return this.chatService.getConversationDetails(data.bookingId, data.adminUserId);
  }

  @MessagePattern('chat:get-archived')
  async getArchivedConversations(@Payload() data: { limit: number; offset: number }) {
    return this.chatService.getArchivedConversations(data.limit, data.offset);
  }

  @MessagePattern('chat:decrypt-archived')
  async decryptArchivedMessages(@Payload() data: { bookingId: string; adminUserId: string; reason?: string }) {
    return this.chatService.decryptArchivedMessages(data.bookingId, data.adminUserId);
  }

  @MessagePattern('chat:restore-conversation')
  async restoreConversation(@Payload() data: { bookingId: string; adminUserId: string; reason?: string }) {
    return this.chatService.restoreConversation(data.bookingId, data.adminUserId);
  }

  @MessagePattern('chat:cleanup-archived')
  async cleanupArchivedConversations(@Payload() data: { daysOld: number; adminUserId: string }) {
    return this.chatService.cleanupOldArchivedConversations(data.daysOld);
  }
}
