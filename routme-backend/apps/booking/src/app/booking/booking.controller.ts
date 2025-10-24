import { BadRequestException, Body, Controller, ForbiddenException, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Req, Request, UseGuards } from '@nestjs/common';
import { BookingService } from './booking.service';
import { BookingFlagScheduler } from './booking.scheduler';
import { CreateBookingDto } from '../../libs/dto/create-booking.dto';
import type { AuthenticatedRequest } from '../../libs/types/authenticated-request';
import { JwtAuthGuard } from '../../libs/jwt/jwt-auth.guard';
import { RolesGuard } from '../../libs/guards/roles.guard';
import { Roles } from '../../libs/decorators/roles.decorator';
import { RenterFlagGuard } from '../../libs/guards/renter-flag.guard';
import { HostFlagGuard } from '../../libs/guards/host-flag.guard';
import { IsRenter } from '../../libs/decorators/is-renter.decorator';
import { IsHost } from '../../libs/decorators/is-host.decorator';
import { CreateReviewDto } from '../../libs/dto/create-review.dto';
import { LoggerService } from '../../libs/logger/logger.service';
@Controller('bookings')
export class BookingController {
  constructor(
    private bookingService: BookingService, 
    private readonly logger: LoggerService,
    private readonly bookingFlagScheduler: BookingFlagScheduler
  ) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('user')
  @Post()
  create(@Request() req: AuthenticatedRequest, @Body() dto: CreateBookingDto) {
    this.logger.log(`Rezervasyon oluşturma işlemi başladı - Kullanıcı ID: ${req.user.sub}`);
    if (!req.user.isRenter) {
      throw new ForbiddenException('Sadece kiracılar rezervasyon yapabilir.');
    }

    return this.bookingService.create(req.user.sub, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('user')
  @IsHost()
  @Patch(':id/accept')
  async acceptBookingByHost(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.bookingService.acceptBookingByHost(id, req.user.sub);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('user')
  @IsHost()
  @Patch(':id/reject')
  async rejectBookingByHost(
    @Param('id') id: string,
    @Body('reason') reason: string, 
    @Req() req: AuthenticatedRequest,
  ) {
    return this.bookingService.rejectBookingByHost(id, req.user.sub, reason);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('user')
  @Patch(':id/cancel')
  async cancelBooking(
    @Param('id') id: string,
    @Body('reason') reason: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const booking = await this.bookingService.findById(id);
    if (!booking) throw new NotFoundException('Rezervasyon bulunamadı.');
    
    // Only renter or host can cancel
    if (booking.renterId !== req.user.sub && booking.hostId !== req.user.sub) {
      throw new ForbiddenException('Bu rezervasyonu iptal etme yetkiniz yok.');
    }

    if (booking.status === 'cancelled') {
      throw new BadRequestException('Bu rezervasyon zaten iptal edilmiş.');
    }

    booking.status = 'cancelled';
    booking.cancelReason = reason;
    await this.bookingService.save(booking);

    // Send cancellation notification
    try {
      await this.bookingService.sendBookingCancelledNotification(booking);
    } catch (err) {
      this.logger.warn(`❌ Cancellation notification gönderilemedi: ${err instanceof Error ? err.message : String(err)}`);
    }

    // Archive the cancelled booking
    await this.bookingService.archiveRejectedBooking(booking.id);

    return { message: 'Rezervasyon başarıyla iptal edildi.' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard, HostFlagGuard)
  @Roles('user')
  @IsHost()
  @Patch(':id/return')
  async returnAndArchiveBooking(
    @Param('id') id: string,
    @Request() req: AuthenticatedRequest,
  ) {
    const booking = await this.bookingService.findById(id);

    if (!booking) {
      throw new NotFoundException('Rezervasyon bulunamadı.');
    }

    if (booking.hostId !== req.user.sub) {
      throw new ForbiddenException('Bu işlemi yalnızca araç sahibi yapabilir.');
    }

    const now = new Date();
    const returnTime = new Date(`${booking.endDate}T${booking.endTime}`);
    const windowStart = new Date(returnTime.getTime() - 60 * 60 * 1000);
    const windowEnd = new Date(returnTime.getTime() + 12 * 60 * 60 * 1000);

    if (now < windowStart || now > windowEnd) {
      throw new BadRequestException('İşlem yapılabilecek zaman aralığında değilsiniz.');
    }

    if (booking.isReturnedByHost) {
      throw new BadRequestException('Araç zaten host tarafından teslim alındı.');
    }

    booking.isReturnedByHost = true;
    await this.bookingService.save(booking);

    // Send dropoff confirmation notification
    try {
      await this.bookingService.sendDropoffConfirmedNotification(booking, 'host');
    } catch (err) {
      this.logger.warn(`❌ Dropoff notification gönderilemedi: ${err instanceof Error ? err.message : String(err)}`);
    }

    if (booking.isReturnedByHost && booking.isReturnedByRenter) {
      await this.bookingService.completeBooking(booking.id);
    }

    return { message: 'Host aracı teslim aldı.' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard, RenterFlagGuard)
  @Roles('user')
  @IsRenter()
  @Patch(':id/pickup/renter')
  async pickupByRenter(
    @Param('id') id: string,
    @Request() req: AuthenticatedRequest,
  ) {
    const booking = await this.bookingService.findById(id);
    if (!booking) throw new NotFoundException('Rezervasyon bulunamadı.');
    if (booking.renterId !== req.user.sub) throw new ForbiddenException('Sadece kiracı işlem yapabilir.');

    const now = new Date();
    const pickupTime = new Date(`${booking.startDate}T${booking.startTime}`);
    const windowStart = new Date(pickupTime.getTime() - 60 * 60 * 1000);
    const windowEnd = new Date(pickupTime.getTime() + 12 * 60 * 60 * 1000);

    if (now < windowStart || now > windowEnd) {
      throw new BadRequestException('İşlem yapılabilecek zaman aralığında değilsiniz.');
    }

    if (booking.isPickedUpByRenter) throw new BadRequestException('Zaten işaretlendi.');

    booking.isPickedUpByRenter = true;
    await this.bookingService.save(booking);

    // Send pickup confirmation notification
    try {
      await this.bookingService.sendPickupConfirmedNotification(booking, 'renter');
    } catch (err) {
      this.logger.warn(`❌ Pickup notification gönderilemedi: ${err instanceof Error ? err.message : String(err)}`);
    }

    return { message: 'Renter aracı teslim aldı.' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard, HostFlagGuard)
  @Roles('user')
  @IsHost()
  @Patch(':id/pickup/host')
  async pickupByHost(
    @Param('id') id: string,
    @Request() req: AuthenticatedRequest,
  ) {
    const booking = await this.bookingService.findById(id);
    if (!booking) throw new NotFoundException('Rezervasyon bulunamadı.');
    if (booking.hostId !== req.user.sub) throw new ForbiddenException('Sadece araç sahibi işlem yapabilir.');

    const now = new Date();
    const pickupTime = new Date(`${booking.startDate}T${booking.startTime}`);
    const windowStart = new Date(pickupTime.getTime() - 60 * 60 * 1000);
    const windowEnd = new Date(pickupTime.getTime() + 12 * 60 * 60 * 1000);

    if (now < windowStart || now > windowEnd) {
      throw new BadRequestException('İşlem yapılabilecek zaman aralığında değilsiniz.');
    }

    if (booking.isPickedUpByHost) throw new BadRequestException('Zaten işaretlendi.');

    booking.isPickedUpByHost = true;
    await this.bookingService.save(booking);

    // Send pickup confirmation notification
    try {
      await this.bookingService.sendPickupConfirmedNotification(booking, 'host');
    } catch (err) {
      this.logger.warn(`❌ Pickup notification gönderilemedi: ${err instanceof Error ? err.message : String(err)}`);
    }

    return { message: 'Host aracı teslim etti.' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard, RenterFlagGuard)
  @Roles('user')
  @IsRenter()
  @Patch(':id/return/renter')
  async returnByRenter(
    @Param('id') id: string,
    @Request() req: AuthenticatedRequest,
  ) {
    const booking = await this.bookingService.findById(id);
    if (!booking) throw new NotFoundException('Rezervasyon bulunamadı.');
    if (booking.renterId !== req.user.sub) throw new ForbiddenException('Sadece kiracı işlem yapabilir.');

    const now = new Date();
    const returnTime = new Date(`${booking.endDate}T${booking.endTime}`);

    const windowStart = new Date(returnTime.getTime() - 60 * 60 * 1000); // 1 saat önce
    const windowEnd = new Date(returnTime.getTime() + 12 * 60 * 60 * 1000); // 12 saat sonrası

    if (now < windowStart || now > windowEnd) {
      throw new BadRequestException('İşlem yapılabilecek zaman aralığında değilsiniz.');
    }

    if (booking.isReturnedByRenter) throw new BadRequestException('Zaten işaretlendi.');

    booking.isReturnedByRenter = true;
    await this.bookingService.save(booking);

    // Send dropoff confirmation notification
    try {
      await this.bookingService.sendDropoffConfirmedNotification(booking, 'renter');
    } catch (err) {
      this.logger.warn(`❌ Dropoff notification gönderilemedi: ${err instanceof Error ? err.message : String(err)}`);
    }

    if (booking.isReturnedByHost && booking.isReturnedByRenter) {
      await this.bookingService.completeBooking(booking.id);
    }

    return { message: 'Renter aracı teslim etti.' };
  }

  // ==================== DEVELOPMENT/TESTING ENDPOINTS ====================
  
  /**
   * Test endpoint for manually triggering cron jobs (development only)
   * Remove or secure this endpoint in production
   */
  @Get('admin/test-cron/:type')
  async testCronJobs(
    @Param('type') type: 'auto-flag' | 'reminders' | 'pickup-dropoff' | 'emergency-cleanup',
  ) {
    if (process.env.NODE_ENV === 'production') {
      throw new BadRequestException('Test endpoints not available in production');
    }

    let result: string;
    
    switch (type) {
      case 'auto-flag':
        await this.bookingFlagScheduler.autoFlagOverdueBookings();
        result = 'Auto-flag job executed manually';
        break;
      case 'reminders':
        await this.bookingFlagScheduler.sendBookingReminders();
        result = 'Booking reminders job executed manually';
        break;
      case 'pickup-dropoff':
        await this.bookingFlagScheduler.sendPickupAndDropoffReminders();
        result = 'Pickup/dropoff reminders job executed manually';
        break;
      case 'emergency-cleanup':
        await this.bookingFlagScheduler.emergencyCleanupJob();
        result = 'Emergency cleanup job executed manually';
        break;
      default:
        throw new BadRequestException('Invalid cron job type');
    }

    return { 
      message: result,
      timestamp: new Date().toISOString(),
      type 
    };
  }

  @UseGuards(JwtAuthGuard, HostFlagGuard)
  @IsHost()
  @Get('/host-bookings/active')
  getHostActiveBookings(@Req() req: AuthenticatedRequest) {
    return this.bookingService.findActiveByHostId(req.user.sub);
  }

  @UseGuards(JwtAuthGuard, HostFlagGuard)
  @IsHost()
  @Get('/host-bookings/history')
  getHostHistoryBookings(@Req() req: AuthenticatedRequest) {
    return this.bookingService.findHistoryByHostId(req.user.sub);
  }

  @UseGuards(JwtAuthGuard, RenterFlagGuard)
  @Roles('user')
  @IsRenter()
  @Get('/renter-bookings/active')
  getRenterActiveBookings(@Req() req: AuthenticatedRequest) {
    return this.bookingService.findActiveByRenterId(req.user.sub);
  }

  @UseGuards(JwtAuthGuard, RenterFlagGuard)
  @IsRenter()
  @Get('/renter-bookings/history')
  getRenterHistoryBookings(@Req() req: AuthenticatedRequest) {
    return this.bookingService.findHistoryByRenterId(req.user.sub);
  }

  @UseGuards(JwtAuthGuard, HostFlagGuard)
  @IsHost()
  @Roles('user')
  @Get('vehicle/:vehicleId/bookings')
  async getBookingsForVehicle(
    @Param('vehicleId', ParseIntPipe) vehicleId: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.bookingService.findAllByVehicleId(vehicleId, req.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Post('review')
  async reviewHost(
    @Body() dto: CreateReviewDto,
    @Req() req: AuthenticatedRequest
  ) {
    return this.bookingService.createReview(dto.bookingId, req.user.sub, dto);
  }
}