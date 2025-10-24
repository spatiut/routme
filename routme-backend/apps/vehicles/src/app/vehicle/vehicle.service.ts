import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Vehicle } from '../entities/vehicle.entity';
import { Repository } from 'typeorm';
import { CreateVehicleDto } from '../../lib/dto/create-vehicle.dto';
import { UpdateVehicleDto } from '../../lib/dto/update-vehicle.dto';
import { Readable } from 'stream';
import { v2 as cloudinary } from 'cloudinary';
import '../../lib/libs/cloudinary.config';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { LoggerService } from '../../lib/logger/logger.service';
function normalizeText(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/İ/g, 'i')
    .replace(/Ğ/g, 'g')
    .replace(/Ü/g, 'u')
    .replace(/Ş/g, 's')
    .replace(/Ö/g, 'o')
    .replace(/Ç/g, 'c');
}

@Injectable()
export class VehicleService {
  private viewCache = new Map<string, number>();
  constructor(
    @InjectRepository(Vehicle)
    private readonly vehicleRepo: Repository<Vehicle>,
    @Inject('AUTH_SERVICE')
    private readonly authClient: ClientProxy,
    @Inject('BOOKING_SERVICE')
    private readonly bookingClient: ClientProxy,
    private readonly logger: LoggerService,
  ) {}

  async createVehicle(dto: CreateVehicleDto, userId: number): Promise<Vehicle> {
    const vehicle = this.vehicleRepo.create({
      ...dto,
      availableFromDate: new Date(dto.availableFromDate),
      availableUntilDate: new Date(dto.availableUntilDate),
      locationCity: normalizeText(dto.locationCity),
      locationDistrict: normalizeText(dto.locationDistrict),
      locationNeighborhood: dto.locationNeighborhood
        ? normalizeText(dto.locationNeighborhood)
        : undefined,
      userId,
      isPublished: true,
    });

    return this.vehicleRepo.save(vehicle);
  }

  async getAllVehicles(): Promise<Vehicle[]> {
    return this.vehicleRepo.find();
  }

  async getVehiclesByUserId(userId: number): Promise<Vehicle[]> {
    return this.vehicleRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async updateVehicle(id: number, dto: UpdateVehicleDto, userId: number): Promise<Vehicle> {
    const vehicle = await this.vehicleRepo.findOne({ where: { id, userId } });
  
    if (!vehicle) {
      throw new ForbiddenException('Bu aracı düzenlemeye yetkiniz yok.');
    }
  
    // Gerekirse normalize et
    if (dto.locationCity) dto.locationCity = normalizeText(dto.locationCity);
    if (dto.locationDistrict) dto.locationDistrict = normalizeText(dto.locationDistrict);
    if (dto.locationNeighborhood) dto.locationNeighborhood = normalizeText(dto.locationNeighborhood);
  
    // Tarih dönüşümü gerekiyorsa yap
    if (dto.availableFromDate) dto.availableFromDate = new Date(dto.availableFromDate).toISOString();
    if (dto.availableUntilDate) dto.availableUntilDate = new Date(dto.availableUntilDate).toISOString();
  
    Object.assign(vehicle, dto);
  
    return this.vehicleRepo.save(vehicle);
  }

  async getVehicleById(id: number, userId: number): Promise<Vehicle> {
    const vehicle = await this.vehicleRepo.findOne({ where: { id, userId } });
    if (!vehicle) {
      throw new ForbiddenException('Bu aracı görüntülemeye yetkiniz yok.');
    }
    return vehicle;
  }

  async deleteVehicle(id: number, userId: number): Promise<{ message: string }> {
    const vehicle = await this.vehicleRepo.findOne({ where: { id, userId } });
  
    if (!vehicle) {
      throw new ForbiddenException('Bu aracı silmeye yetkiniz yok.');
    }
  
    await this.vehicleRepo.remove(vehicle);
  
    return { message: 'Araç başarıyla silindi.' };
  }

  
  async searchVehicles(params: {
    city?: string;
    district?: string;
    neighborhood?: string;
    latitude?: string;
    longitude?: string;
    pickupDate?: string;
    pickupTime?: string;
    dropoffDate?: string;
    dropoffTime?: string;
    placeId?: string;
    minPrice?: string;
    maxPrice?: string;
    seatCount?: string;
    gearType?: string;
    fuelType?: string;
  }): Promise<Vehicle[]> {
      this.logger.log(`Gelen parametreler: ${JSON.stringify(params)}`);
  
    const query = this.vehicleRepo
      .createQueryBuilder('vehicle')
      .select([
        'vehicle.id',
        'vehicle.userId',
        'vehicle.brand',
        'vehicle.model',
        'vehicle.year',
        'vehicle.color',
        'vehicle.pricePerDay',
        'vehicle.locationCity',
        'vehicle.locationDistrict',
        'vehicle.locationNeighborhood',
        'vehicle.formattedAddress',
        'vehicle.latitude',
        'vehicle.longitude',
        'vehicle.imageUrls',
        'vehicle.mileage',
        'vehicle.fuelType',
        'vehicle.gearType',
        'vehicle.seatCount',
        'vehicle.isPublished',
      ])
      .where('vehicle.isPublished = true');
  
    const {
      city,
      district,
      neighborhood,
      latitude,
      longitude,
      pickupDate,
      pickupTime,
      dropoffDate,
      dropoffTime,
      placeId,
      minPrice,
      maxPrice,
      seatCount,
      gearType,
      fuelType,
    } = params;
  
    const normalizedCity = city ? normalizeText(city) : undefined;
    const normalizedDistrict = district ? normalizeText(district) : undefined;
    const normalizedNeighborhood = neighborhood ? normalizeText(neighborhood) : undefined;
  
    if (placeId === 'current-location' && latitude && longitude) {
      const lat = Number(latitude);
      const lng = Number(longitude);
  
      query.andWhere(`
        (6371 * acos(
          cos(radians(:lat)) * cos(radians(vehicle.latitude)) *
          cos(radians(vehicle.longitude) - radians(:lng)) +
          sin(radians(:lat)) * sin(radians(vehicle.latitude))
        )) < 10
      `, { lat, lng });
    } else if (normalizedCity) {
      query.andWhere('vehicle.locationCity = :city', { city: normalizedCity });
  
      if (normalizedDistrict) {
        query.andWhere('vehicle.locationDistrict = :district', { district: normalizedDistrict });
      }
  
      if (normalizedNeighborhood && normalizedNeighborhood !== normalizedDistrict) {
        query.andWhere('vehicle.locationNeighborhood = :neighborhood', { neighborhood: normalizedNeighborhood });
      }
    }
  
    // Pickup ve dropoff tarih/saat kontrolü
    if (pickupDate && pickupTime) {
      query.andWhere(
        `(vehicle.availableFromDate < :pickupDate OR (vehicle.availableFromDate = :pickupDate AND vehicle.availableFromTime <= :pickupTime))`,
        {
          pickupDate,
          pickupTime,
        },
      );
    }
  
    if (dropoffDate && dropoffTime) {
      query.andWhere(
        `(vehicle.availableUntilDate > :dropoffDate OR (vehicle.availableUntilDate = :dropoffDate AND vehicle.availableUntilTime >= :dropoffTime))`,
        {
          dropoffDate,
          dropoffTime,
        },
      );
    }

    if (minPrice) {
      query.andWhere('vehicle.pricePerDay >= :minPrice', { minPrice: Number(minPrice) });
    }
    if (maxPrice) {
      query.andWhere('vehicle.pricePerDay <= :maxPrice', { maxPrice: Number(maxPrice) });
    }
    if (seatCount) {
      query.andWhere('vehicle.seatCount = :seatCount', { seatCount: Number(seatCount) });
    }
    if (gearType) {
      query.andWhere('vehicle.gearType = :gearType', { gearType });
    }
    if (fuelType) {
      query.andWhere('vehicle.fuelType = :fuelType', { fuelType });
    }
  
    this.logger.log(`Çalıştırılan SQL sorgusu: ${query.getSql()}`);
    const vehicles = await query.getMany();

    this.logger.log(`🚩 Başlangıç: vehicles count ${vehicles.length}`);

    // Filter vehicles by availability if dates are provided
    let availableVehicles = vehicles;
    if (pickupDate && dropoffDate) {
      this.logger.log(`🔍 Filtering vehicles by availability | pickupDate=${pickupDate}, dropoffDate=${dropoffDate}`);
      this.logger.log(`🔍 Total vehicles before availability filter: ${vehicles.length}`);
      
      const availabilityChecks = await Promise.all(
        vehicles.map(async (vehicle) => {
          this.logger.log(`🔍 Checking availability for vehicle ${vehicle.id} (${vehicle.brand} ${vehicle.model})`);
          const isAvailable = await this.checkVehicleAvailability(vehicle.id, pickupDate, dropoffDate);
          this.logger.log(`🔍 Vehicle ${vehicle.id} availability result: ${isAvailable}`);
          return { vehicle, isAvailable };
        })
      );
      
      const availableChecks = availabilityChecks.filter(check => check.isAvailable);
      const unavailableChecks = availabilityChecks.filter(check => !check.isAvailable);
      
      this.logger.log(`📊 Availability results:`);
      this.logger.log(`   - Available vehicles: ${availableChecks.length}`);
      this.logger.log(`   - Unavailable vehicles: ${unavailableChecks.length}`);
      
      if (unavailableChecks.length > 0) {
        this.logger.log(`❌ Unavailable vehicles: ${JSON.stringify(unavailableChecks.map(check => ({
          id: check.vehicle.id,
          brand: check.vehicle.brand,
          model: check.vehicle.model
        })))}`);
      }
      
      availableVehicles = availableChecks.map(check => check.vehicle);
      
      this.logger.log(`✅ Availability filtered: ${vehicles.length} → ${availableVehicles.length} vehicles`);
    } else {
      this.logger.log(`⚠️ No dates provided, skipping availability filter`);
    }

    const enrichedVehicles = await Promise.all(
      availableVehicles.map(async (vehicle) => {
        this.logger.log(`🚩 vehicle ID: ${vehicle.id}`);
        this.logger.log(`🚚 userId: ${vehicle.userId}`); // 🔥 Hedef bu

        try {
          const host = await firstValueFrom(
            this.authClient.send({ cmd: 'auth:get-host-public' }, vehicle.userId)
          );

          this.logger.log(`✅ Host enrich: ${JSON.stringify(host)}`);

          return {
            ...vehicle,
            host,
          };
        } catch (err) {
          this.logger.error(`🚨 Host bilgisi alınamadı: vehicleId=${vehicle.id}`, err instanceof Error ? err.message : String(err));
          return {
            ...vehicle,
            host: null,
          };
        }
      })
    );
    this.logger.log(`🚀 enrichedVehicles[0].host: ${JSON.stringify(enrichedVehicles[0]?.host)}`);

    return enrichedVehicles;
  }

  async findById(id: number) {
    const vehicle = await this.vehicleRepo.findOneBy({ id });
    if (!vehicle) throw new NotFoundException('Araç bulunamadı');
  
    let host = null;
    try {
      host = await firstValueFrom(
        this.authClient.send({ cmd: 'auth:get-host-public' }, vehicle.userId),
      );
    } catch (err) {
      console.warn(`⚠️ Host bilgisi alınamadı (vehicleId=${id}):`, err);
    }
  
    return { ...vehicle, host };
  }

  /**
   * Check if a vehicle is available for the given date range
   */
  private async checkVehicleAvailability(
    vehicleId: number, 
    startDate: string, 
    endDate: string
  ): Promise<boolean> {
    this.logger.log(`🔍 Checking availability for vehicle ${vehicleId} | startDate=${startDate}, endDate=${endDate}`);
    
    try {
      // First try microservice communication
      this.logger.log(`📡 Attempting microservice availability check for vehicle ${vehicleId}`);
      
      const conflictingBookings = await firstValueFrom(
        this.bookingClient.send('booking:check-availability', {
          vehicleId,
          startDate,
          endDate,
        })
      );
      
      this.logger.log(`📡 Microservice response for vehicle ${vehicleId}:`, conflictingBookings);
      
      const isAvailable = !conflictingBookings || conflictingBookings.length === 0;
      this.logger.log(`✅ Vehicle ${vehicleId} availability: ${isAvailable} (microservice)`);
      
      return isAvailable;
    } catch (error) {
      this.logger.error(`❌ Microservice availability check failed for vehicle ${vehicleId}:`, error instanceof Error ? error.message : String(error));
      
      // Fallback: Direct database query
      this.logger.log(`🔄 Falling back to direct database query for vehicle ${vehicleId}`);
      
      try {
        // Direct query to check for conflicting bookings
        const conflictingBookings = await this.vehicleRepo.query(
          `SELECT b.id, b.startDate, b.endDate, b.status 
           FROM booking b 
           WHERE b."vehicleId" = $1 
           AND b.status IN ('approved', 'pending')
           AND (
             (b.startDate <= $2 AND b.endDate >= $3) OR
             (b.startDate >= $2 AND b.startDate <= $3) OR
             (b.endDate >= $2 AND b.endDate <= $3)
           )`,
          [vehicleId, endDate, startDate]
        );
        
        this.logger.log(`🗄️ Direct DB query result for vehicle ${vehicleId}:`, conflictingBookings);
        
        const isAvailable = conflictingBookings.length === 0;
        this.logger.log(`✅ Vehicle ${vehicleId} availability: ${isAvailable} (direct DB)`);
        
        return isAvailable;
      } catch (dbError) {
        this.logger.error(`❌ Direct database query also failed for vehicle ${vehicleId}:`, dbError instanceof Error ? dbError.message : String(dbError));
        // If both methods fail, assume the vehicle is available (safer default)
        this.logger.warn(`⚠️ Assuming vehicle ${vehicleId} is available due to query failures`);
        return true;
      }
    }
  }

  async uploadMultipleVehicleImages(userId: number, files: Array<{ buffer: Buffer; originalname: string }>): Promise<string[]> {
    const uploadResults = await Promise.all(files.map(file => this.uploadToCloudinary(file)));
  
    const urls = uploadResults.map(result => result.secure_url); // ✅ sadece URL'ler döner
  
    // (isteğe bağlı: DB’ye burada kaydet)
    // await this.vehicleRepo.update(vehicleId, { imageUrls: urls });
  
    return urls;
  }

  async uploadToCloudinary(file: { buffer: Buffer }) {
    return new Promise<any>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'vehicles',
          resource_type: 'image',
        },
        (error: any, result: any) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
  
      const readable = new Readable();
      readable.push(file.buffer);
      readable.push(null);
      readable.pipe(stream);
    });
  }

  async incrementViewOncePerIp(vehicleId: number, ip: string) {
    const cacheKey = `${ip}-${vehicleId}`;

    if (this.viewCache.has(cacheKey)) {
      return { message: 'View zaten sayıldı.' };
    }

    const vehicle = await this.vehicleRepo.findOne({ where: { id: vehicleId } });
    if (!vehicle) throw new NotFoundException('Araç bulunamadı');

    vehicle.totalViews += 1;
    await this.vehicleRepo.save(vehicle);

    this.viewCache.set(cacheKey, Date.now());

    // 🔄 Opsiyonel: cache’i 1 saat sonra temizle
    setTimeout(() => {
      this.viewCache.delete(cacheKey);
    }, 1000 * 60 * 60);

    return { message: 'View başarıyla eklendi.' };
  }
}