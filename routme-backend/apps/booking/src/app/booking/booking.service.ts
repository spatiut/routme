import { BadRequestException, ForbiddenException, Inject, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { CreateBookingDto } from '../../libs/dto/create-booking.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, MoreThanOrEqual, Repository } from 'typeorm';
import { Booking } from '../entities/booking.entity';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { InsuranceService } from '../insurance/insurance.service';
import { BookingArchive } from '../entities/booking-archive.entity';
import { CreateReviewDto } from '../../libs/dto/create-review.dto';
import { LoggerService } from '../../libs/logger/logger.service';
interface VehicleBasicInfo {
  id: number;
  userId: number;
  pricePerDay: number;
  isPublished: boolean;
  availableFromDate: string;
  availableFromTime: string;
  availableUntilDate: string;
  availableUntilTime: string;
  brand: string;
  model: string;
}

interface RenterBrief {
  fullName: string;
  email: string;
  phoneNumber: string;
  profilePhotoUrl?: string;
}

interface HostBrief {
  fullName: string;
  email: string;
  phoneNumber: string;
  profilePhotoUrl?: string;
}

export enum MailTemplate {
  VERIFICATION_LINK = 'verification-link',
  PASSWORD_RESET_LINK = 'password-reset-link',
  ACCOUNT_UPDATED = 'account-updated',
  APPLICATION_RECEIVED = 'application-received',
  IDENTITY_APPROVED = 'identity-approved',
  BOOKING_CREATED = 'booking-created',
}

@Injectable()
export class BookingService {
  constructor(
    @InjectRepository(Booking)
    private readonly repo: Repository<Booking>,
    @Inject('AUTH_SERVICE')
    private readonly authClient: ClientProxy,
    @Inject('VEHICLE_SERVICE')
    private readonly vehicleClient: ClientProxy,
    private readonly insuranceService: InsuranceService,
    @InjectRepository(BookingArchive)
    private readonly bookingArchiveRepo: Repository<BookingArchive>,
    @Inject('REVIEW_SERVICE')
    private readonly reviewClient: ClientProxy,
    @Inject('MAIL_SERVICE') private readonly mailClient: ClientProxy,
    @Inject('NOTIFICATION_SERVICE') private readonly notificationClient: ClientProxy,
    private readonly logger: LoggerService,
  ) {}  

  async create(userId: number, dto: CreateBookingDto) {
    this.logger.log('Rezervasyon oluşturma işlemi başladı');
    this.logger.log(`userId: ${userId}`);
    this.logger.log(`dto: ${JSON.stringify(dto)}`);
    let vehicle: VehicleBasicInfo;
    let renter: RenterBrief;
    let host: HostBrief;
  
    try {
      vehicle = await firstValueFrom(
        this.vehicleClient.send({ cmd: 'vehicle:get-basic-info' }, dto.vehicleId)
      );
      this.logger.log(`Gelen vehicle TCP cevabı: ${JSON.stringify(vehicle)}`);
    } catch (err: any) {
      this.logger.error(`vehicleClient hatası: ${err?.message}`);
      throw new BadRequestException('Araç bilgisi alınamadı.');
    }
  
    try{
      renter = await firstValueFrom(
        this.authClient.send({ cmd: 'auth:get-renter-brief' }, userId)
      );
      this.logger.log(`Gelen renter TCP cevabı: ${JSON.stringify(renter)}`);
    } catch (err: any) {
      this.logger.error('❌ renter null geldi!');
      throw new BadRequestException('Renter bilgisi alınamadı.');
    }
    this.logger.log(`vehicle.userId: ${vehicle?.userId}`);
    try{
      host = await firstValueFrom(
        this.authClient.send({ cmd: 'auth:get-host-brief' }, vehicle.userId)
      );
      this.logger.log(`Gelen host TCP cevabı: ${JSON.stringify(host)}`);
    } catch (err: any) {
      this.logger.error('❌ host null geldi!');
      throw new BadRequestException('Host bilgisi alınamadı.');
    }
  
    if (!vehicle.isPublished) {
      throw new BadRequestException('Araç yayında değil.');
    }
  
    // Tarih ve saat müsaitlik kontrolü
    this.logger.log(`🔍 end: ${dto.endDate}, ${dto.endTime}`);
    this.logger.log(`📦 araç müsait: ${vehicle.availableFromDate}, ${vehicle.availableFromTime}, →, ${vehicle.availableUntilDate}, ${vehicle.availableUntilTime}`);
    if (
      new Date(dto.startDate) < new Date(vehicle.availableFromDate) ||
      new Date(dto.endDate) > new Date(vehicle.availableUntilDate) ||
      (
        dto.startDate === vehicle.availableFromDate &&
        dto.startTime < vehicle.availableFromTime
      ) ||
      (
        dto.endDate === vehicle.availableUntilDate &&
        dto.endTime > vehicle.availableUntilTime
      )
    ) {
      throw new BadRequestException('Seçilen tarih/saatler aracın müsaitlik aralığında değil.');
    }
  
    // Çakışma kontrolü
    const conflict = await this.repo.findOne({
      where: {
        vehicleId: dto.vehicleId,
        startDate: LessThanOrEqual(dto.endDate),
        endDate: MoreThanOrEqual(dto.startDate),
      },
    });
    if (conflict) {
      throw new BadRequestException('Bu tarihlerde rezervasyon mevcut.');
    }
  
    // Fiyat hesaplama
    const dayCount = this.calculateDayDifference(dto.startDate, dto.endDate);
    const totalPrice = dayCount * vehicle.pricePerDay;
    const bookingCode = `BKG-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
  
    // Sigorta poliçesi oluştur
    const insurance = await this.insuranceService.createPolicy({
      bookingCode,
      fullName: renter.fullName,
      email: renter.email,
      vehicleId: dto.vehicleId,
      startDate: dto.startDate,
      endDate: dto.endDate,
    });
  
    const booking = this.repo.create({
      ...dto,
      userId: userId,
      status: 'pending',
      isPaid: true,
      totalPrice,
      bookingCode,
  
      // Renter snapshot
      renterId: userId, // ✅ çünkü `userId` parametre olarak zaten geliyor
      renterFullName: renter.fullName,
      renterEmail: renter.email,
      renterPhoneNumber: renter.phoneNumber,
      renterProfilePhotoUrl: renter.profilePhotoUrl,
  
      // Host snapshot
      hostId: vehicle.userId,
      hostFullName: host.fullName,
      hostEmail: host.email,
      hostPhoneNumber: host.phoneNumber,
      hostProfilePhotoUrl: host.profilePhotoUrl,
  
      // Sigorta snapshot
      insurancePolicyId: insurance.policyId,
      insuranceProvider: insurance.provider,
      isInsured: true,
      insuranceNote: insurance.note,
      isAcceptedByHost: false,
    });

    const saved = await this.repo.save(booking);
    this.logger.log('✅ Booking oluşturuldu');
    
    // Send notification to renter
    try {
      await this.sendBookingCreatedNotification(saved);
    } catch (err) {
      this.logger.error(`❌ Notification gönderilemedi: ${err instanceof Error ? err.message : String(err)}`);
    }
    
    // Send notification to host about new booking request
    try {
      await this.sendHostBookingNotification(saved);
    } catch (err) {
      this.logger.error(`❌ Host notification gönderilemedi: ${err instanceof Error ? err.message : String(err)}`);
    }
    
    try {
      await firstValueFrom(
        this.mailClient.send('mail:send', {
          to: renter.email,
          template: MailTemplate.BOOKING_CREATED,
          payload: {
            name: renter.fullName,
            vehicleName: `${vehicle.brand} ${vehicle.model}`,
            startDate: dto.startDate,
            endDate: dto.endDate,
          },
        }),
      );
    } catch (err) {
      this.logger.error(`❌ Renter için rezervasyon maili gönderilemedi: ${err instanceof Error ? err.message : String(err)}`);
      throw new InternalServerErrorException('Renter için rezervasyon maili gönderilemedi.');
    }
    this.logger.log('✅ Renter için rezervasyon maili gönderildi');
    try {
      await firstValueFrom(
        this.mailClient.send('mail:send', {
          to: host.email,
          template: MailTemplate.BOOKING_CREATED,
          payload: {
            name: host.fullName,
            vehicleName: `${vehicle.brand} ${vehicle.model}`,
            startDate: dto.startDate,
            endDate: dto.endDate,
          },
        }),
      );
    } catch (err) {
      this.logger.error(`❌ Host için rezervasyon maili gönderilemedi: ${err instanceof Error ? err.message : String(err)}`);
      throw new InternalServerErrorException('Host için rezervasyon maili gönderilemedi.');
    }
    this.logger.log('✅ Host için rezervasyon maili gönderildi');
    // 🔄 Host kazancına fiyatı ekle
    try {
      await firstValueFrom(
        this.authClient.send({ cmd: 'auth:add-to-host-earning' }, {
          hostId: vehicle.userId,
          amount: totalPrice,
        })
      );
    } catch (err: any) {
      this.logger.error(`❌ Host kazancı güncellenemedi: ${err instanceof Error ? err.message : String(err)}`);
    }
    this.logger.log('✅ Host kazancı güncellendi');
    // 🧾 Araç istatistiklerini güncelle
    try {
      await firstValueFrom(
        this.vehicleClient.send(
          { cmd: 'vehicle:add-booking-stats' },
          { vehicleId: dto.vehicleId, amount: totalPrice }
        )
      );
    } catch (err: any) {
      this.logger.error(`🚨 Araç istatistik güncelleme başarısız: ${err instanceof Error ? err.message : String(err)}`);
    }
    this.logger.log('✅ Araç istatistik güncellendi');
    try {
      await firstValueFrom(
        this.authClient.send(
          { cmd: 'auth:add-to-host-earning' },
          { hostId: vehicle.userId, amount: totalPrice }
        )
      );
    } catch (err: any) {
      this.logger.error(`🚨 Host kazancı güncellenemedi: ${err instanceof Error ? err.message : String(err)}`);
    }
    this.logger.log('✅ Booking başarıyla tamamlandı, HTTP response dönüyor');
    return saved;
  }

  async acceptBookingByHost(bookingId: string, hostId: number) {
    const booking = await this.repo.findOneBy({ id: bookingId });
    if (!booking) throw new NotFoundException('Rezervasyon bulunamadı.');
  
    const hostIdFromVehicle = await firstValueFrom(
      this.vehicleClient.send<number>('vehicle:get-host-id', booking.vehicleId)
    );
  
    if (hostIdFromVehicle !== hostId) {
      throw new ForbiddenException('Bu işlem için yetkiniz yok.');
    }
  
    if (booking.isAcceptedByHost) {
      throw new BadRequestException('Bu rezervasyon zaten onaylanmış.');
    }
  
    booking.isAcceptedByHost = true;
    booking.status = 'approved'; 
    await this.repo.save(booking);
    
    // Send notification to renter
    try {
      await this.sendBookingApprovedNotification(booking);
    } catch (err) {
      this.logger.error(`❌ Approval notification gönderilemedi: ${err instanceof Error ? err.message : String(err)}`);
    }
  
    return { message: 'Rezervasyon başarıyla onaylandı.' };
  }

  async rejectBookingByHost(id: string, hostId: number, reason: string) {
    const booking = await this.repo.findOne({ where: { id } });
    if (!booking) {
      throw new NotFoundException('Rezervasyon bulunamadı.');
    }
  
    const vehicle = await firstValueFrom(
      this.vehicleClient.send<VehicleBasicInfo>('vehicle:get-basic-info', booking.vehicleId)
    );
  
    if (vehicle.userId !== hostId) {
      throw new ForbiddenException('Bu rezervasyonu reddetme yetkiniz yok.');
    }
  
    booking.isAcceptedByHost = false;
    booking.hostRejectReason = reason;
    booking.status = 'rejected';
  
    await this.repo.save(booking);
    
    // Send notification to renter
    try {
      await this.sendBookingRejectedNotification(booking);
    } catch (err) {
      this.logger.error(`❌ Rejection notification gönderilemedi: ${err instanceof Error ? err.message : String(err)}`);
    }
  
    await this.archiveRejectedBooking(booking.id);
  
    return {
      message: 'Rezervasyon reddedildi ve arşivlendi.',
      bookingId: booking.id,
    };
  }
  
  async completeBooking(bookingId: string) {
    const booking = await this.repo.findOne({ where: { id: bookingId } });
  
    if (!booking) {
      throw new NotFoundException('Rezervasyon bulunamadı.');
    }
  
    if (!booking.isReturnedByHost || !booking.isReturnedByRenter) {
      throw new BadRequestException('Rezervasyon henüz her iki tarafça teslim edilmedi.');
    }
  
    const archive = this.bookingArchiveRepo.create({
      originalBookingId: booking.id,
      vehicleId: booking.vehicleId,
      startDate: booking.startDate,
      endDate: booking.endDate,
      totalPrice: booking.totalPrice,
      bookingCode: booking.bookingCode,
  
      // 👤 Renter snapshot
      renterId: booking.renterId,
      renterFullName: booking.renterFullName,
      renterEmail: booking.renterEmail,
      renterPhoneNumber: booking.renterPhoneNumber,
  
      // 🧑‍💼 Host snapshot
      hostId: booking.hostId,
      hostFullName: booking.hostFullName,
      hostEmail: booking.hostEmail,
      hostPhoneNumber: booking.hostPhoneNumber,
  
      // 📍 Detaylar
      pickupLocation: booking.pickupLocation,
      dropoffLocation: booking.dropoffLocation,
      notes: booking.notes,
  
      // 🛡️ Sigorta
      insurancePolicyId: booking.insurancePolicyId,
      insuranceProvider: booking.insuranceProvider,
      isInsured: booking.isInsured,
      insuranceNote: booking.insuranceNote,
  
      // ⏱️ Gecikme & Yorum
      delayInHours: booking.delayInHours,
      rating: booking.rating,
      reviewGiven: booking.reviewGiven,
  
      // 📌 Statü ve flag'ler
      status: booking.status,
      isReturnedByHost: booking.isReturnedByHost,
      isReturnedByRenter: booking.isReturnedByRenter,
      isPickedUpByHost: booking.isPickedUpByHost,
      isPickedUpByRenter: booking.isPickedUpByRenter,
    });
  
    await this.bookingArchiveRepo.save(archive);
    await this.repo.delete(bookingId);
    
    // Send notification to renter
    try {
      await this.sendBookingCompletedNotification(booking);
    } catch (err) {
      this.logger.error(`❌ Completion notification gönderilemedi: ${err instanceof Error ? err.message : String(err)}`);
    }
  
    return { message: 'Rezervasyon başarıyla arşivlendi.' };
  }

  async archiveRejectedBooking(bookingId: string) {
    const booking = await this.repo.findOne({ where: { id: bookingId } });
  
    if (!booking) {
      throw new NotFoundException('Rezervasyon bulunamadı.');
    }
  
    const archive = this.bookingArchiveRepo.create({
      originalBookingId: booking.id,
      vehicleId: booking.vehicleId,
      startDate: booking.startDate,
      endDate: booking.endDate,
      totalPrice: booking.totalPrice,
      bookingCode: booking.bookingCode,
  
      renterId: booking.renterId,
      renterFullName: booking.renterFullName,
      renterEmail: booking.renterEmail,
      renterPhoneNumber: booking.renterPhoneNumber,
  
      hostId: booking.hostId,
      hostFullName: booking.hostFullName,
      hostEmail: booking.hostEmail,
      hostPhoneNumber: booking.hostPhoneNumber,
  
      pickupLocation: booking.pickupLocation,
      dropoffLocation: booking.dropoffLocation,
      notes: booking.notes,
  
      insurancePolicyId: booking.insurancePolicyId,
      insuranceProvider: booking.insuranceProvider,
      isInsured: booking.isInsured,
      insuranceNote: booking.insuranceNote,
  
      delayInHours: booking.delayInHours,
      rating: booking.rating,
      reviewGiven: booking.reviewGiven,
  
      status: 'rejected', // 🔴 Önemli
      isReturnedByHost: false,
      isReturnedByRenter: false,
      isPickedUpByHost: false,
      isPickedUpByRenter: false,
    });
  
    await this.bookingArchiveRepo.save(archive);
    await this.repo.delete(bookingId);
  
    return { message: 'Reddedilen rezervasyon arşivlendi.' };
  }

  async findById(id: string) {
    return this.repo.findOneBy({ id });
  }

  async save(booking: Booking) {
    return this.repo.save(booking);
  }

  async findActiveByHostId(hostId: number) {
    const bookings = await this.repo.find({
      where: { hostId, isReturnedByHost: false },
      order: { createdAt: 'DESC' },
    });
  
    const vehicleIds = bookings.map((b) => b.vehicleId);
    let vehicles;

    try {
      vehicles = await firstValueFrom(
        this.vehicleClient.send('vehicle:get-brief-list', { ids: vehicleIds }),
      );
    } catch (err) {
      this.logger.error(`❌ vehicle:get-brief-list hatası: ${err instanceof Error ? err.message : String(err)}`);
      throw new BadRequestException('Araç listesi alınamadı.');
    }
  
    return bookings.map((b) => {
      const vehicle = vehicles.find((v: any) => v.id === b.vehicleId);
      return {
        id: b.id,
        userId: b.userId,
        vehicleId: b.vehicleId,
        startDate: b.startDate,
        endDate: b.endDate,
        startTime: b.startTime,
        endTime: b.endTime,
        isPaid: b.isPaid,
        totalPrice: b.totalPrice,
        paymentDate: b.paymentDate,
        status: b.status,
        cancelReason: b.cancelReason,
  
        renterFullName: b.renterFullName,
        renterProfilePhotoUrl: b.renterProfilePhotoUrl,
  
        bookingCode: b.bookingCode,
        notes: b.notes,
        createdByAdminId: b.createdByAdminId,
        pickupLocation: b.pickupLocation,
        dropoffLocation: b.dropoffLocation,
        wasLateReturn: b.wasLateReturn,
        delayInHours: b.delayInHours,
        rating: b.rating,
        reviewGiven: b.reviewGiven,
        createdAt: b.createdAt,
        updatedAt: b.updatedAt,
        insurancePolicyId: b.insurancePolicyId,
        isInsured: b.isInsured,
        insuranceProvider: b.insuranceProvider,
        insuranceNote: b.insuranceNote,
        isPickedUpByHost: b.isPickedUpByHost,
        isReturnedByHost: b.isReturnedByHost,
        isPickedUpByRenter: b.isPickedUpByRenter,
        isReturnedByRenter: b.isReturnedByRenter,
        isAcceptedByHost: b.isAcceptedByHost,
        hostRejectReason: b.hostRejectReason,
  
        vehicleBrand: vehicle?.brand,
        vehicleModel: vehicle?.model,
        vehiclePlate: vehicle?.vehiclePlate,
      };
    });
  }
  
  async findHistoryByHostId(hostId: number) {
    const bookings = await this.bookingArchiveRepo.find({
      where: { hostId },
      order: { archivedAt: 'DESC' }, 
    });
  
    const vehicleIds = bookings.map((b) => b.vehicleId);
    let vehicles;

    try {
      vehicles = await firstValueFrom(
        this.vehicleClient.send('vehicle:get-brief-list', { ids: vehicleIds }),
      );
    } catch (err) {
      this.logger.error(`❌ vehicle:get-brief-list hatası: ${err instanceof Error ? err.message : String(err)}`);
      throw new BadRequestException('Araç listesi alınamadı.');
    }
  
    return bookings.map((b) => {
      const vehicle = vehicles.find((v: any) => v.id === b.vehicleId);
      return {
        id: b.originalBookingId, 
        vehicleId: b.vehicleId,
        startDate: b.startDate,
        endDate: b.endDate,
        totalPrice: b.totalPrice,
        status: b.status,
        bookingCode: b.bookingCode,
  
        renterFullName: b.renterFullName,
        renterEmail: b.renterEmail,
        renterPhoneNumber: b.renterPhoneNumber,
  
        delayInHours: b.delayInHours,
        rating: b.rating,
        reviewGiven: b.reviewGiven,
        insuranceProvider: b.insuranceProvider,
        pickupLocation: b.pickupLocation,
        dropoffLocation: b.dropoffLocation,
  
        isPickedUpByHost: b.isPickedUpByHost,
        isPickedUpByRenter: b.isPickedUpByRenter,
        isReturnedByHost: b.isReturnedByHost,
        isReturnedByRenter: b.isReturnedByRenter,
        isReviewed: b.isReviewed,
        
        vehicleBrand: vehicle?.brand,
        vehicleModel: vehicle?.model,
        vehiclePlate: vehicle?.vehiclePlate,
      };
    });
  }

  async findActiveByRenterId(renterId: number) {
    const bookings = await this.repo.find({
      where: { renterId, isReturnedByRenter: false },
      order: { createdAt: 'DESC' },
    });
  
    const vehicleIds = bookings.map(b => b.vehicleId);
  
    let vehicles;

    try {
      vehicles = await firstValueFrom(
        this.vehicleClient.send('vehicle:get-brief-list', { ids: vehicleIds }),
      );
    } catch (err) {
      this.logger.error(`❌ vehicle:get-brief-list hatası: ${err instanceof Error ? err.message : String(err)}`);
      throw new BadRequestException('Araç listesi alınamadı.');
    }
  
    return bookings.map((b) => {
      const vehicle = vehicles.find((v: any) => v.id === b.vehicleId);
      return {
        id: b.id,
        userId: b.userId,
        vehicleId: b.vehicleId,
        startDate: b.startDate,
        endDate: b.endDate,
        startTime: b.startTime,
        endTime: b.endTime,
        isPaid: b.isPaid,
        totalPrice: b.totalPrice,
        paymentDate: b.paymentDate,
        status: b.status,
        cancelReason: b.cancelReason,
  
        hostFullName: b.hostFullName,
        hostProfilePhotoUrl: b.hostProfilePhotoUrl,
  
        bookingCode: b.bookingCode,
        notes: b.notes,
        createdByAdminId: b.createdByAdminId,
        pickupLocation: b.pickupLocation,
        dropoffLocation: b.dropoffLocation,
        wasLateReturn: b.wasLateReturn,
        delayInHours: b.delayInHours,
        rating: b.rating,
        reviewGiven: b.reviewGiven,
        createdAt: b.createdAt,
        updatedAt: b.updatedAt,
        insurancePolicyId: b.insurancePolicyId,
        isInsured: b.isInsured,
        insuranceProvider: b.insuranceProvider,
        insuranceNote: b.insuranceNote,
        isPickedUpByHost: b.isPickedUpByHost,
        isReturnedByHost: b.isReturnedByHost,
        isPickedUpByRenter: b.isPickedUpByRenter,
        isReturnedByRenter: b.isReturnedByRenter,
        isAcceptedByHost: b.isAcceptedByHost,
        hostRejectReason: b.hostRejectReason,
  
        vehicleBrand: vehicle?.brand,
        vehicleModel: vehicle?.model,
        vehiclePlate: vehicle?.vehiclePlate,
      };
    });
  }

  async findHistoryByRenterId(renterId: number) {
    const bookings = await this.bookingArchiveRepo.find({
      where: { renterId },
      order: { archivedAt: 'DESC' },
    });
  
    const vehicleIds = bookings.map((b) => b.vehicleId);
  
    let vehicles;

    try {
      vehicles = await firstValueFrom(
        this.vehicleClient.send('vehicle:get-brief-list', { ids: vehicleIds }),
      );
    } catch (err) {
      this.logger.error(`❌ vehicle:get-brief-list hatası: ${err instanceof Error ? err.message : String(err)}`);
      throw new BadRequestException('Araç listesi alınamadı.');
    }
  
    return bookings.map((b) => {
      const vehicle = vehicles.find((v: any) => v.id === b.vehicleId);
      return {
        id: b.originalBookingId,
        vehicleId: b.vehicleId,
        startDate: b.startDate,
        endDate: b.endDate,
        totalPrice: b.totalPrice,
        status: b.status,
        bookingCode: b.bookingCode,
  
        hostFullName: b.hostFullName,
        hostEmail: b.hostEmail,
        hostPhoneNumber: b.hostPhoneNumber,
  
        pickupLocation: b.pickupLocation,
        dropoffLocation: b.dropoffLocation,
        delayInHours: b.delayInHours,
        rating: b.rating,
        reviewGiven: b.reviewGiven,
        insuranceProvider: b.insuranceProvider,
  
        isPickedUpByHost: b.isPickedUpByHost,
        isPickedUpByRenter: b.isPickedUpByRenter,
        isReturnedByHost: b.isReturnedByHost,
        isReturnedByRenter: b.isReturnedByRenter,
        isReviewed: b.isReviewed,
  
        vehicleBrand: vehicle?.brand,
        vehicleModel: vehicle?.model,
        vehiclePlate: vehicle?.vehiclePlate,
      };
    });
  }

  async findAllByVehicleId(vehicleId: number, hostId: number) {
    // Araca gerçekten bu host'un sahip olup olmadığını kontrol et
    const hostIdFromVehicle = await firstValueFrom(
      this.vehicleClient.send<number>('vehicle:get-host-id', vehicleId)
    );
  
    if (hostIdFromVehicle !== hostId) {
      throw new ForbiddenException('Bu araca ait rezervasyonları görme yetkiniz yok.');
    }
  
    // Hem aktif hem geçmiş rezervasyonları getir
    const activeBookings = await this.repo.find({
      where: { vehicleId },
      order: { createdAt: 'DESC' },
    });
  
    const archivedBookings = await this.bookingArchiveRepo.find({
      where: { vehicleId },
      order: { archivedAt: 'DESC' },
    });
  
    return {
      active: activeBookings,
      archived: archivedBookings,
    };
  }

  async createReview(bookingId: string, userId: number, dto: CreateReviewDto) {
    // 1. Arşivden çekiyoruz artık
    this.logger.log(`🧪 Gelen bookingId: ${bookingId}`);
    const booking = await this.bookingArchiveRepo.findOne({
      where: { originalBookingId: bookingId },
    });
    this.logger.log(`📦 Bulunan Booking: ${JSON.stringify(booking)}`);
  
    if (!booking) throw new NotFoundException('Rezervasyon bulunamadı.');
    if (booking.renterId !== userId) throw new ForbiddenException('Yetkisiz işlem.');
    if (!booking.isReturnedByRenter || !booking.isReturnedByHost) {
      throw new BadRequestException('Rezervasyon henüz tamamlanmamış.');
    }
    if (booking.isReviewed) {
      throw new BadRequestException('Bu rezervasyon zaten değerlendirilmiş.');
    }
  
    // 2. Review servisine mesaj gönderiyoruz (daha fazla bilgiyle)
    try {
      await firstValueFrom(
        this.reviewClient.send('review:create', {
          bookingId,
          renterId: booking.renterId,
          renterFullName: booking.renterFullName,
          renterEmail: booking.renterEmail,
          hostId: booking.hostId,
          hostFullName: booking.hostFullName,
          hostEmail: booking.hostEmail,
          rating: dto.rating,
          comment: dto.comment,
        }),
      );
    } catch (err) {
      this.logger.error(`❌ Review servisine yorum gönderilemedi: ${err instanceof Error ? err.message : String(err)}`);
      throw new BadRequestException('Yorum oluşturulurken bir hata oluştu.');
    }
  
    // 3. Artık bu booking değerlendirildi
    booking.isReviewed = true;
    await this.bookingArchiveRepo.save(booking);
  
    return { message: 'Değerlendirme kaydedildi.' };
  }

  // Notification methods
  async sendBookingNotification(
    userId: number,
    type: 'booking_request' | 'booking_accepted' | 'booking_rejected' | 'booking_cancelled' | 'booking_completed',
    title: string,
    body: string,
    data?: Record<string, any>
  ) {
    this.logger.log(`🔔 Attempting to send notification: ${type} for userId: ${userId}`);
    this.logger.log(`📝 Notification data: ${JSON.stringify({ userId, type, title, body, data })}`);
    
    // Test notification service connection
    try {
      this.logger.log(`🔍 Testing notification service connection...`);
      const testResult = await firstValueFrom(
        this.notificationClient.send('test-connection', { message: 'test' })
      );
      this.logger.log(`✅ Notification service connection test successful: ${JSON.stringify(testResult)}`);
    } catch (error) {
      this.logger.error(`❌ Notification service connection test failed: ${error instanceof Error ? error.message : String(error)}`);
    }
    
    try {
      const result = await firstValueFrom(
        this.notificationClient.send('notification:create', {
          userId: userId, // Send as number
          type,
          title,
          body,
          data,
          priority: 'high',
        })
      );
      this.logger.log(`✅ Notification sent successfully for booking event: ${type} - userId: ${userId}, title: ${title}`);
      this.logger.log(`📤 Notification result: ${JSON.stringify(result)}`);
    } catch (error) {
      this.logger.error(`❌ Failed to send notification for ${type}: ${error instanceof Error ? error.message : String(error)}`);
      this.logger.error(`🔍 Error details: ${JSON.stringify(error)}`);
    }
  }

  async sendBookingCreatedNotification(booking: Booking) {
    const vehicle = await this.getVehicleDetails(booking.vehicleId);
    const title = 'Rezervasyon Başarıyla Oluşturuldu';
    const body = `${vehicle.brand} ${vehicle.model} için rezervasyonunuz oluşturuldu. Rezervasyon kodu: ${booking.bookingCode}`;
    
    await this.sendBookingNotification(
      booking.userId,
      'booking_request',
      title,
      body,
      {
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        vehicleBrand: vehicle.brand,
        vehicleModel: vehicle.model,
        startDate: booking.startDate,
        endDate: booking.endDate,
      }
    );
  }

  async sendBookingApprovedNotification(booking: Booking) {
    const vehicle = await this.getVehicleDetails(booking.vehicleId);
    const title = 'Rezervasyon Onaylandı!';
    const body = `${vehicle.brand} ${vehicle.model} için rezervasyonunuz ev sahibi tarafından onaylandı.`;
    
    await this.sendBookingNotification(
      booking.userId,
      'booking_accepted',
      title,
      body,
      {
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        vehicleBrand: vehicle.brand,
        vehicleModel: vehicle.model,
        startDate: booking.startDate,
        endDate: booking.endDate,
        hostName: booking.hostFullName,
      }
    );
  }

  async sendBookingRejectedNotification(booking: Booking) {
    const vehicle = await this.getVehicleDetails(booking.vehicleId);
    const title = 'Rezervasyon Reddedildi';
    const body = `${vehicle.brand} ${vehicle.model} için rezervasyonunuz ev sahibi tarafından reddedildi.`;
    
    await this.sendBookingNotification(
      booking.userId,
      'booking_rejected',
      title,
      body,
      {
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        vehicleBrand: vehicle.brand,
        vehicleModel: vehicle.model,
        rejectReason: booking.hostRejectReason,
      }
    );
  }

  async sendBookingCancelledNotification(booking: Booking) {
    const vehicle = await this.getVehicleDetails(booking.vehicleId);
    const title = 'Rezervasyon İptal Edildi';
    const body = `${vehicle.brand} ${vehicle.model} için rezervasyonunuz iptal edildi.`;
    
    await this.sendBookingNotification(
      booking.userId,
      'booking_cancelled',
      title,
      body,
      {
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        vehicleBrand: vehicle.brand,
        vehicleModel: vehicle.model,
        cancelReason: booking.cancelReason,
      }
    );
  }

  async sendBookingReminderNotification(booking: Booking) {
    const vehicle = await this.getVehicleDetails(booking.vehicleId);
    const title = 'Rezervasyon Hatırlatması';
    const body = `Unutmayın! ${vehicle.brand} ${vehicle.model} için rezervasyonunuz yarın başlıyor.`;
    
    await this.sendBookingNotification(
      booking.userId,
      'booking_request', // Changed from booking_reminder to booking_request
      title,
      body,
      {
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        vehicleBrand: vehicle.brand,
        vehicleModel: vehicle.model,
        startDate: booking.startDate,
        startTime: booking.startTime,
        pickupLocation: booking.pickupLocation,
      }
    );
  }

  async sendBookingCompletedNotification(booking: Booking) {
    const vehicle = await this.getVehicleDetails(booking.vehicleId);
    const title = 'Rezervasyon Tamamlandı';
    const body = `Rezervasyon tamamlandı. Dilerseniz Araç Sahibini değerlendirebilirsiniz.`;
    
    await this.sendBookingNotification(
      booking.userId,
      'booking_completed',
      title,
      body,
      {
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        vehicleBrand: vehicle.brand,
        vehicleModel: vehicle.model,
        endDate: booking.endDate,
        totalPrice: booking.totalPrice,
      }
    );
  }

  // New notification methods for pickup and dropoff events
  async sendPickupReminderNotification(booking: Booking) {
    const vehicle = await this.getVehicleDetails(booking.vehicleId);
    
    // Send to renter
    await this.sendBookingNotification(
      booking.userId,
      'booking_request',
      'Araç Teslim Alma Zamanı Yaklaştı',
      `${vehicle.brand} ${vehicle.model} için araç teslim alma zamanınız 1 saat içinde başlıyor.`,
      {
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        vehicleBrand: vehicle.brand,
        vehicleModel: vehicle.model,
        startDate: booking.startDate,
        startTime: booking.startTime,
        pickupLocation: booking.pickupLocation,
      }
    );

    // Send to host
    await this.sendBookingNotification(
      booking.hostId,
      'booking_request',
      'Araç Teslim Etme Zamanı Yaklaştı',
      `${vehicle.brand} ${vehicle.model} aracınızı teslim etme zamanınız 1 saat içinde başlıyor.`,
      {
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        vehicleBrand: vehicle.brand,
        vehicleModel: vehicle.model,
        startDate: booking.startDate,
        startTime: booking.startTime,
        renterName: booking.renterFullName,
      }
    );
  }

  async sendDropoffReminderNotification(booking: Booking) {
    const vehicle = await this.getVehicleDetails(booking.vehicleId);
    
    // Send to renter
    await this.sendBookingNotification(
      booking.userId,
      'booking_request',
      'Araç İade Zamanı Yaklaştı',
      `${vehicle.brand} ${vehicle.model} aracını iade etme zamanınız 1 saat içinde başlıyor.`,
      {
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        vehicleBrand: vehicle.brand,
        vehicleModel: vehicle.model,
        endDate: booking.endDate,
        endTime: booking.endTime,
        dropoffLocation: booking.dropoffLocation,
      }
    );

    // Send to host
    await this.sendBookingNotification(
      booking.hostId,
      'booking_request',
      'Araç Teslim Alma Zamanı Yaklaştı',
      `${vehicle.brand} ${vehicle.model} aracınızı teslim alma zamanınız 1 saat içinde başlıyor.`,
      {
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        vehicleBrand: vehicle.brand,
        vehicleModel: vehicle.model,
        endDate: booking.endDate,
        endTime: booking.endTime,
        renterName: booking.renterFullName,
      }
    );
  }

  async sendPickupConfirmedNotification(booking: Booking, confirmedBy: 'host' | 'renter') {
    const vehicle = await this.getVehicleDetails(booking.vehicleId);
    
    if (confirmedBy === 'host') {
      // Notify renter that host confirmed pickup
      await this.sendBookingNotification(
        booking.userId,
        'booking_request',
        'Araç Teslim Edildi',
        `${vehicle.brand} ${vehicle.model} araç sahibi tarafından teslim edildi olarak işaretlendi.`,
        {
          bookingId: booking.id,
          bookingCode: booking.bookingCode,
          vehicleBrand: vehicle.brand,
          vehicleModel: vehicle.model,
        }
      );
    } else {
      // Notify host that renter confirmed pickup
      await this.sendBookingNotification(
        booking.hostId,
        'booking_request',
        'Araç Teslim Alındı',
        `${vehicle.brand} ${vehicle.model} kiracı tarafından teslim alındı olarak işaretlendi.`,
        {
          bookingId: booking.id,
          bookingCode: booking.bookingCode,
          vehicleBrand: vehicle.brand,
          vehicleModel: vehicle.model,
          renterName: booking.renterFullName,
        }
      );
    }
  }

  async sendDropoffConfirmedNotification(booking: Booking, confirmedBy: 'host' | 'renter') {
    const vehicle = await this.getVehicleDetails(booking.vehicleId);
    
    if (confirmedBy === 'renter') {
      // Notify host that renter confirmed dropoff
      await this.sendBookingNotification(
        booking.hostId,
        'booking_request',
        'Araç İade Edildi',
        `${vehicle.brand} ${vehicle.model} kiracı tarafından iade edildi olarak işaretlendi.`,
        {
          bookingId: booking.id,
          bookingCode: booking.bookingCode,
          vehicleBrand: vehicle.brand,
          vehicleModel: vehicle.model,
          renterName: booking.renterFullName,
        }
      );
    } else {
      // Notify renter that host confirmed dropoff
      await this.sendBookingNotification(
        booking.userId,
        'booking_request',
        'Araç Teslim Alındı',
        `${vehicle.brand} ${vehicle.model} araç sahibi tarafından teslim alındı olarak işaretlendi.`,
        {
          bookingId: booking.id,
          bookingCode: booking.bookingCode,
          vehicleBrand: vehicle.brand,
          vehicleModel: vehicle.model,
        }
      );
    }
  }

  // Add notifications for host when booking is created, approved, rejected
  async sendHostBookingNotification(booking: Booking) {
    const vehicle = await this.getVehicleDetails(booking.vehicleId);
    const title = 'Yeni Rezervasyon Talebi';
    const body = `${vehicle.brand} ${vehicle.model} aracınız için yeni bir rezervasyon talebi aldınız.`;
    
    await this.sendBookingNotification(
      booking.hostId,
      'booking_request',
      title,
      body,
      {
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        vehicleBrand: vehicle.brand,
        vehicleModel: vehicle.model,
        startDate: booking.startDate,
        endDate: booking.endDate,
        renterName: booking.renterFullName,
      }
    );
  }

  private async getVehicleDetails(vehicleId: number) {
    try {
      const vehicle = await firstValueFrom(
        this.vehicleClient.send({ cmd: 'vehicle:get-basic-info' }, vehicleId)
      );
      return vehicle;
    } catch (error) {
      this.logger.error(`❌ Failed to get vehicle details for ${vehicleId}: ${error instanceof Error ? error.message : String(error)}`);
      return { brand: 'Vehicle', model: 'Unknown' };
    }
  }

  private calculateDayDifference(start: string, end: string): number {
    const startDate = new Date(start);
    const endDate = new Date(end);
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(diffDays, 1); // minimum 1 gün
  }
}
