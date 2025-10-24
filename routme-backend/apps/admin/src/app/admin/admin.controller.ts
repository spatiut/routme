import {
  Controller,
  Post,
  UseGuards,
  Req,
  Body,
  Res,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../libs/jwt/jwt-auth.guard';
import { RolesGuard } from '../../libs/guards/roles.guard';
import { Roles } from '../../libs/decorators/roles.decorators';
import { Role } from '../../libs/enum/role.enum';
import type { AuthenticatedRequest } from '../../libs/types/authenticated-request';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { AdminService } from './admin.service';
import type { Response, Request as ExpressRequest } from 'express';
import { ApproveIdentityDto } from '../../libs/dto/approve-identity.dto';
import { ApproveDriverLicenseDto } from '../../libs/dto/approve-driver-licence.dto';
import { RejectVerificationDto } from '../../libs/dto/reject-verification.dto';
import { AdminLoginDto } from '../../libs/dto/admin-login.dto';
import { 
  GetArchivedConversationsDto, 
  DecryptConversationDto, 
  RestoreConversationDto, 
  CleanupArchivedConversationsDto,
} from '../../libs/dto/chat-management.dto';

@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('dashboard')
  @Roles(Role.ADMIN, Role.SUPERADMIN)
  async adminDashboard(@Req() req: AuthenticatedRequest) {
    return this.adminService.getDashboard(req.user);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  getMe(@Req() req: AuthenticatedRequest) {
    return this.adminService.getMe(req.user.sub);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('manage-users')
  @Roles(Role.SUPERADMIN)
  async manageUsers(@Req() req: AuthenticatedRequest) {
    return this.adminService.getManageUsers(req.user);
  }

  @Post('login')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  async adminLogin(
    @Body() dto: AdminLoginDto,
    @Req() req: ExpressRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.adminService.adminLogin(dto, req, res);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('logout')
  @Roles(Role.ADMIN, Role.SUPERADMIN)
  async adminLogout(@Res({ passthrough: true }) res: Response) {
    return this.adminService.adminLogout(res);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get('pending-identities')
  @Roles(Role.ADMIN, Role.SUPERADMIN)
  async getPendingIdentities() {
    return this.adminService.getPendingIdentities();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get('pending-driver-licenses')
  @Roles(Role.ADMIN, Role.SUPERADMIN)
  async getPendingDriverLicenses() {
    return this.adminService.getPendingDriverLicenses();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('approve-identity/:userId')
  @Roles(Role.ADMIN, Role.SUPERADMIN)
  async approveIdentityFromAdmin(
    @Param('userId') userId: number,
    @Body() dto: ApproveIdentityDto,
  ) {
    return this.adminService.approveIdentity(userId, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('approve-driver-license/:userId')
  @Roles(Role.ADMIN, Role.SUPERADMIN)
  async approveDriverLicenseFromAdmin(
    @Param('userId') userId: number,
    @Body() dto: ApproveDriverLicenseDto,
  ) {
    return this.adminService.approveDriverLicense(userId, dto);
  }

  @Patch('reject-identity/:userId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPERADMIN)
  async rejectIdentity(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() dto: RejectVerificationDto,
  ) {
    return this.adminService.rejectIdentity(userId, dto.reason);
  }

  @Patch('reject-driver-license/:userId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPERADMIN)
  async rejectDriverLicense(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() dto: RejectVerificationDto,
  ) {
    return this.adminService.rejectDriverLicense(userId, dto.reason);
  }

  // ==================== CHAT MANAGEMENT ENDPOINTS ====================

  /**
   * View conversation details including encryption status
   * Available to Admin and SuperAdmin
   */
  @Get('chat/conversation/:bookingId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  async viewConversationDetails(
    @Param('bookingId') bookingId: string,
    @Req() req: AuthenticatedRequest
  ) {
    return this.adminService.viewConversationDetails({ bookingId }, req.user);
  }

  /**
   * Get archived/deleted conversations
   * Available to Admin and SuperAdmin
   */
  @Get('chat/archived')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async getArchivedConversations(
    @Query() dto: GetArchivedConversationsDto,
    @Req() req: AuthenticatedRequest
  ) {
    return this.adminService.getArchivedConversations(dto, req.user);
  }

  /**
   * Decrypt archived conversation messages
   * Available to Admin and SuperAdmin
   */
  @Post('chat/decrypt')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Throttle({ default: { limit: 10, ttl: 300000 } }) // 10 requests per 5 minutes
  async decryptConversation(
    @Body() dto: DecryptConversationDto,
    @Req() req: AuthenticatedRequest
  ) {
    return this.adminService.decryptConversationMessages(dto, req.user);
  }

  /**
   * Restore a deleted conversation
   * Available to Admin and SuperAdmin
   */
  @Post('chat/restore')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async restoreConversation(
    @Body() dto: RestoreConversationDto,
    @Req() req: AuthenticatedRequest
  ) {
    return this.adminService.restoreConversation(dto, req.user);
  }

  /**
   * Clean up old archived conversations
   * Only available to SuperAdmin
   */
  @Post('chat/cleanup')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Throttle({ default: { limit: 1, ttl: 3600000 } }) // 1 request per hour
  async cleanupArchivedConversations(
    @Body() dto: CleanupArchivedConversationsDto,
    @Req() req: AuthenticatedRequest
  ) {
    return this.adminService.cleanupArchivedConversations(dto, req.user);
  }


}