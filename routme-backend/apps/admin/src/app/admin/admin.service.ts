import { Injectable, ForbiddenException, Inject, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request as ExpressRequest, Response } from 'express';
import { Role } from '../../libs/enum/role.enum';
import { JwtPayload } from '../../libs/jwt/jwt-payload.type';
import { successResponse } from '../../libs/helpers/response.helpers';
import { ApproveIdentityDto } from '../../libs/dto/approve-identity.dto';
import { ApproveDriverLicenseDto } from '../../libs/dto/approve-driver-licence.dto';
import { AdminLoginDto } from '../../libs/dto/admin-login.dto';
import { ClientProxy } from '@nestjs/microservices';
import { callSafe } from '../../libs/helpers/call-safe';
import { 
  GetArchivedConversationsDto, 
  DecryptConversationDto, 
  RestoreConversationDto, 
  CleanupArchivedConversationsDto,
  ViewConversationDetailsDto 
} from '../../libs/dto/chat-management.dto';
import { LoggerService } from '../../libs/logger/logger.service';

type AdminPayload = {
  id: number;
  email: string;
  role: 'admin' | 'superadmin';
};
@Injectable()
export class AdminService {
    constructor(
        private readonly configService: ConfigService,
        @Inject('AUTH_SERVICE')
        private readonly authClient: ClientProxy,
        @Inject('NOTIFICATION_SERVICE')
        private readonly notificationClient: ClientProxy,
        @Inject('CHAT_SERVICE')
        private readonly chatClient: ClientProxy,
        private readonly logger: LoggerService,
    ) {}    

    getDashboard(user: JwtPayload) {
        return successResponse('✅ Admin dashboard erişimi başarılı.', { user });
    }

    getManageUsers(user: JwtPayload) {
        return successResponse('✅ Kullanıcı yönetimi (sadece SuperAdmin).', { user });
    }

    async adminLogin(dto: AdminLoginDto, req: ExpressRequest, res: Response) {
      const user = await callSafe<AdminPayload>(
        this.authClient.send('auth:validate-user', dto),
        'auth:validate-user',
        'Giriş başarısız.'
      );
    
      if (!user || (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN)) {
        throw new ForbiddenException('Admin yetkisi bulunmuyor veya kullanıcı geçersiz.');
      }
    
      const ipAddress = req.ip || req.connection?.remoteAddress || '';
      const userAgent = req.headers['user-agent'] || '';
    
      const accessToken = await callSafe(
        this.authClient.send('auth:create-token', {
          user,
          ipAddress,
          userAgent,
          expiresIn: '30m',
        }),
        'auth:create-token',
        'Token oluşturulamadı.'
      );
    
      res.cookie('admin_access_token', accessToken, {
        httpOnly: true,
        secure: this.configService.get('NODE_ENV') === 'production',
        sameSite: 'strict',
        path: '/',
        maxAge: 30 * 60 * 1000,
      });
    
      await callSafe(
        this.authClient.send('auth:audit-log', {
          userId: user.id,
          action: 'ADMIN_LOGIN',
          ipAddress,
          userAgent,
        }),
        'auth:audit-log',
        'Loglama sırasında bir hata oluştu.'
      );
    
      return successResponse('✅ Admin girişi başarılı.', { user });
    }
    
    async getMe(userId: number) {
      const user = await callSafe<AdminPayload>(
        this.authClient.send('auth:get-admin-profile', { id: userId }),
        'auth:get-admin-profile',
        'Kullanıcı bilgisi getirilemedi.'
      );
    
      return successResponse('Admin bilgisi getirildi.', { user });
    }
    
    adminLogout(res: Response) {
      res.clearCookie('admin_access_token', { path: '/' });
      return successResponse('🛑 Admin çıkışı başarılı.');
    }
    
    async getPendingIdentities() {
      const response = await callSafe(
        this.authClient.send('admin:get-pending-identities', {}),
        'admin:get-pending-identities',
        'Bekleyen kimlikler getirilemedi.'
      );
    
      return successResponse('Bekleyen kimlik doğrulamaları getirildi.', response);
    }
    
    async getPendingDriverLicenses() {
      const response = await callSafe(
        this.authClient.send('admin:get-pending-driver-licenses', {}),
        'admin:get-pending-driver-licenses',
        'Bekleyen ehliyetler getirilemedi.'
      );
    
      return successResponse('Bekleyen ehliyet doğrulamaları getirildi.', response);
    }
    
    async approveIdentity(userId: number, dto: ApproveIdentityDto) {
      const result = await callSafe(
        this.authClient.send('admin:approve-identity', { userId, dto }),
        'admin:approve-identity',
        'Kimlik onaylanamadı.'
      );

      // Send approval notification
      try {
        await this.sendIdentityApprovalNotification(userId, true);
      } catch (notificationError) {
        console.warn('Failed to send identity approval notification:', notificationError);
        // Don't fail the approval if notification fails
      }

      return successResponse('✅ Kimlik başarıyla onaylandı.', result);
    }

    async approveDriverLicense(userId: number, dto: ApproveDriverLicenseDto) {
      const result = await callSafe(
        this.authClient.send('admin:approve-driver-license', { userId, dto }),
        'admin:approve-driver-license',
        'Ehliyet onaylanamadı.'
      );

      // Send approval notification
      try {
        await this.sendDriverLicenseApprovalNotification(userId, true);
      } catch (notificationError) {
        console.warn('Failed to send driver license approval notification:', notificationError);
        // Don't fail the approval if notification fails
      }

      return successResponse('✅ Ehliyet doğrulandı ve bilgiler kaydedildi.', result);
    }

    async rejectIdentity(userId: number, reason: string) {
      const result = await callSafe(
        this.authClient.send('admin:reject-identity', { userId, reason }),
        'admin:reject-identity',
        'Kimlik reddedilemedi.'
      );

      // Send rejection notification
      try {
        await this.sendIdentityApprovalNotification(userId, false, reason);
      } catch (notificationError) {
        console.warn('Failed to send identity rejection notification:', notificationError);
        // Don't fail the rejection if notification fails
      }

      return successResponse('❌ Kimlik reddedildi ve görseller silindi.', result);
    }

    async rejectDriverLicense(userId: number, reason: string) {
      const result = await callSafe(
        this.authClient.send('admin:reject-driver-license', { userId, reason }),
        'admin:reject-driver-license',
        'Ehliyet reddedilemedi.'
      );

      // Send rejection notification
      try {
        await this.sendDriverLicenseApprovalNotification(userId, false, reason);
      } catch (notificationError) {
        console.warn('Failed to send driver license rejection notification:', notificationError);
        // Don't fail the rejection if notification fails
      }

      return successResponse('❌ Ehliyet reddedildi ve görseller silindi.', result);
    }

    // ==================== CHAT MANAGEMENT ====================

    /**
     * View conversation details including encryption status (Admin+)
     */
    async viewConversationDetails(dto: ViewConversationDetailsDto, adminUser: JwtPayload) {
      this.logger.log(`🔍 Admin viewing conversation details | admin=${adminUser.email}, bookingId=${dto.bookingId}`);
      
      try {
        const result = await callSafe(
          this.chatClient.send('chat:get-conversation-details', {
            bookingId: dto.bookingId,
            adminUserId: adminUser.sub,
          }),
          'chat:get-conversation-details',
          'Failed to get conversation details'
        );

        this.logger.log(`✅ Retrieved conversation details | admin=${adminUser.email}, bookingId=${dto.bookingId}`);
        
        return successResponse('Conversation details retrieved successfully', {
          bookingId: dto.bookingId,
          ...result,
          viewedBy: adminUser.email,
          viewedAt: new Date().toISOString(),
        });
      } catch (error) {
        this.logger.error(`❌ Failed to get conversation details:`, error instanceof Error ? error.message : String(error));
        throw error;
      }
    }

    /**
     * Get archived/deleted conversations with encryption status
     */
    async getArchivedConversations(dto: GetArchivedConversationsDto, adminUser: JwtPayload) {
      this.logger.log(`🔍 Admin viewing archived conversations | admin=${adminUser.email}, limit=${dto.limit}, offset=${dto.offset}`);
      
      try {
        const result = await callSafe(
          this.chatClient.send('chat:get-archived', {
            limit: dto.limit || 50,
            offset: dto.offset || 0,
          }),
          'chat:get-archived',
          'Failed to get archived conversations'
        );

        this.logger.log(`✅ Retrieved ${result.total} archived conversations | admin=${adminUser.email}`);
        
        return successResponse('Archived conversations retrieved successfully', {
          conversations: result.conversations.map((conv: any) => ({
            ...conv,
            isEncrypted: conv.compressedData?.isEncrypted || false,
            encryptionAlgorithm: conv.compressedData?.encryptionMetadata?.algorithm || null,
            encryptionDate: conv.compressedData?.encryptionMetadata?.encryptionDate || null,
          })),
          total: result.total,
          totalSize: result.totalSize,
          pagination: {
            limit: dto.limit || 50,
            offset: dto.offset || 0,
            hasMore: (dto.offset || 0) + (dto.limit || 50) < result.total,
          }
        });
      } catch (error) {
        this.logger.error(`❌ Failed to get archived conversations:`, error instanceof Error ? error.message : String(error));
        throw error;
      }
    }

    /**
     * Decrypt and view archived conversation messages (Admin+)
     */
    async decryptConversationMessages(dto: DecryptConversationDto, adminUser: JwtPayload) {
      // Both Admin and SuperAdmin can decrypt conversations
      if (adminUser.role !== Role.ADMIN && adminUser.role !== Role.SUPERADMIN) {
        this.logger.warn(`🚫 Unauthorized decryption attempt | admin=${adminUser.email}, bookingId=${dto.bookingId}`);
        throw new ForbiddenException('Only Admin and SuperAdmin can decrypt conversation messages');
      }

      this.logger.log(`🔓 Admin decrypting conversation | admin=${adminUser.email} (${adminUser.role}), bookingId=${dto.bookingId}, reason=${dto.reason}`);
      
      try {
        const result = await callSafe(
          this.chatClient.send('chat:decrypt-archived', {
            bookingId: dto.bookingId,
            adminUserId: adminUser.sub,
            reason: dto.reason || 'Admin review',
          }),
          'chat:decrypt-archived',
          'Failed to decrypt conversation messages'
        );

        if (!result.success) {
          throw new BadRequestException(result.error || 'Decryption failed');
        }

        // Log the decryption action for audit purposes
        this.logger.log(`🔐 Conversation decrypted successfully | admin=${adminUser.email} (${adminUser.role}), bookingId=${dto.bookingId}, messageCount=${result.messages?.length || 0}`);
        
        // Send audit notification
        try {
          await callSafe(
            this.notificationClient.send('notification:create', {
              userId: adminUser.sub,
              type: 'admin_action',
              title: 'Conversation Decrypted',
              body: `${adminUser.role} ${adminUser.email} decrypted conversation for booking ${dto.bookingId}`,
              data: {
                action: 'decrypt_conversation',
                bookingId: dto.bookingId,
                reason: dto.reason,
                adminId: adminUser.sub,
                adminRole: adminUser.role,
                timestamp: new Date().toISOString(),
              },
              priority: 'high',
            }),
            'notification:create',
            'Failed to send audit notification'
          );
        } catch (notificationError) {
          this.logger.warn(`⚠️ Failed to send audit notification:`, notificationError instanceof Error ? notificationError.message : String(notificationError));
        }

        return successResponse('Conversation decrypted successfully', {
          bookingId: dto.bookingId,
          messages: result.messages,
          metadata: result.metadata,
          decryptedBy: adminUser.email,
          decryptedByRole: adminUser.role,
          decryptedAt: new Date().toISOString(),
          reason: dto.reason,
        });
      } catch (error) {
        this.logger.error(`❌ Failed to decrypt conversation:`, error instanceof Error ? error.message : String(error));
        throw error;
      }
    }

    /**
     * Restore a deleted conversation (Admin+)
     */
    async restoreConversation(dto: RestoreConversationDto, adminUser: JwtPayload) {
      this.logger.log(`🔄 Admin restoring conversation | admin=${adminUser.email}, bookingId=${dto.bookingId}, reason=${dto.reason}`);
      
      try {
        await callSafe(
          this.chatClient.send('chat:restore-conversation', {
            bookingId: dto.bookingId,
            adminUserId: adminUser.sub,
            reason: dto.reason || 'Admin restoration',
          }),
          'chat:restore-conversation',
          'Failed to restore conversation'
        );

        this.logger.log(`✅ Conversation restored successfully | admin=${adminUser.email}, bookingId=${dto.bookingId}`);
        
        return successResponse('Conversation restored successfully', {
          bookingId: dto.bookingId,
          restoredBy: adminUser.email,
          restoredAt: new Date().toISOString(),
          reason: dto.reason,
        });
      } catch (error) {
        this.logger.error(`❌ Failed to restore conversation:`, error instanceof Error ? error.message : String(error));
        throw error;
      }
    }

    /**
     * Clean up old archived conversations (SuperAdmin only)
     */
    async cleanupArchivedConversations(dto: CleanupArchivedConversationsDto, adminUser: JwtPayload) {
      // Only SuperAdmin can perform cleanup
      if (adminUser.role !== Role.SUPERADMIN) {
        throw new ForbiddenException('Only SuperAdmin can cleanup archived conversations');
      }

      if (!dto.confirmPermanentDeletion) {
        throw new BadRequestException('Permanent deletion confirmation required');
      }

      this.logger.log(`🧹 SuperAdmin cleaning up old conversations | admin=${adminUser.email}, daysOld=${dto.daysOld}`);
      
      try {
        const result = await callSafe(
          this.chatClient.send('chat:cleanup-archived', {
            daysOld: dto.daysOld || 365,
            adminUserId: adminUser.sub,
          }),
          'chat:cleanup-archived',
          'Failed to cleanup archived conversations'
        );

        this.logger.log(`✅ Cleanup completed | admin=${adminUser.email}, deleted=${result.deletedCount}, freedSpace=${result.freedSpace} bytes`);
        
        return successResponse('Archived conversations cleaned up successfully', {
          deletedCount: result.deletedCount,
          freedSpaceBytes: result.freedSpace,
          freedSpaceMB: Math.round(result.freedSpace / 1024 / 1024 * 100) / 100,
          cleanedBy: adminUser.email,
          cleanedAt: new Date().toISOString(),
          retentionDays: dto.daysOld,
        });
      } catch (error) {
        this.logger.error(`❌ Failed to cleanup archived conversations:`, error instanceof Error ? error.message : String(error));
        throw error;
      }
    }

    // Notification helper methods
    private async sendIdentityApprovalNotification(userId: number, isApproved: boolean, reason?: string) {
      const title = isApproved ? 'Kimlik Doğrulaması Onaylandı' : 'Kimlik Doğrulaması Reddedildi';
      const body = isApproved 
        ? 'Kimlik doğrulamanız başarıyla onaylandı. Artık tüm özelliklerimizi kullanabilirsiniz.'
        : `Kimlik doğrulamanız reddedildi. Sebep: ${reason || 'Belirtilmedi'}`;

      await callSafe(
        this.notificationClient.send('notification:create', {
          userId,
          type: isApproved ? 'identity_approved' : 'identity_rejected',
          title,
          body,
          data: {
            isApproved,
            reason: reason || null,
          },
          priority: 'high',
        }),
        'notification:create',
        'Kimlik onay bildirimi gönderilemedi.'
      );
    }

    private async sendDriverLicenseApprovalNotification(userId: number, isApproved: boolean, reason?: string) {
      const title = isApproved ? 'Ehliyet Doğrulaması Onaylandı' : 'Ehliyet Doğrulaması Reddedildi';
      const body = isApproved 
        ? 'Ehliyet doğrulamanız başarıyla onaylandı. Artık araç kiralayabilir ve ev sahibi olabilirsiniz.'
        : `Ehliyet doğrulamanız reddedildi. Sebep: ${reason || 'Belirtilmedi'}`;

      await callSafe(
        this.notificationClient.send('notification:create', {
          userId,
          type: isApproved ? 'driver_license_approved' : 'driver_license_rejected',
          title,
          body,
          data: {
            isApproved,
            reason: reason || null,
          },
          priority: 'high',
        }),
        'notification:create',
        'Ehliyet onay bildirimi gönderilemedi.'
      );
    }
}