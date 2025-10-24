import { Controller, NotFoundException } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { InjectRepository } from '@nestjs/typeorm';
import { Vehicle } from '../entities/vehicle.entity';
import { In, Repository } from 'typeorm';
import { LoggerService } from '../../lib/logger/logger.service';
@Controller()
export class VehicleMessageController {
  constructor(
    @InjectRepository(Vehicle)
    private readonly vehicleRepo: Repository<Vehicle>,
    private readonly logger: LoggerService,
  ) {}

  @MessagePattern({ cmd: 'vehicle:get-basic-info' })
  async getBasicInfo(vehicleId: number) {
    this.logger.log(`📥 TCP: vehicle:get-basic-info alındı ${vehicleId}`);
  
    const vehicle = await this.vehicleRepo.findOne({
      where: { id: vehicleId },
      select: [
        'id',
        'userId',
        'pricePerDay',
        'isPublished',
        'availableFromDate',
        'availableFromTime',
        'availableUntilDate',
        'availableUntilTime',
        'brand',
        'model',
      ],
    });
  
    if (!vehicle?.isPublished) {
      return null;
    }
  
    return vehicle;
  }

  @MessagePattern({ cmd: 'vehicle:add-booking-stats' })
  async addBookingStats(@Payload() data: { vehicleId: number; amount: number }) {
    const vehicle = await this.vehicleRepo.findOne({
      where: { id: data.vehicleId },
    });

    if (!vehicle) {
      throw new RpcException(new NotFoundException('Araç bulunamadı.'));
    }

    vehicle.totalBookings += 1;
    vehicle.totalVehicleEarnings += data.amount;

    return await this.vehicleRepo.save(vehicle);
  }

  @MessagePattern('vehicle:get-brief')
  async getBrief(@Payload() data: { vehicleId: number }) {
    const vehicle = await this.vehicleRepo.findOneBy({ id: data.vehicleId });
    if (!vehicle) return null;

    return {
      id: vehicle.id,
      brand: vehicle.brand,
      model: vehicle.model,
      pricePerDay: vehicle.pricePerDay,
      image: vehicle.imageUrls?.[0],
      formattedAddress: vehicle.formattedAddress,
      vehiclePlate: vehicle.vehiclePlate,
    };
  }

  @MessagePattern('vehicle:get-brief-list')
  async getBriefList(@Payload() data: { ids: number[] }) {
    const vehicles = await this.vehicleRepo.find({
      where: { id: In(data.ids) },
    });

    return vehicles.map((v) => ({
      id: v.id,
      brand: v.brand,
      model: v.model,
      pricePerDay: v.pricePerDay,
      image: v.imageUrls?.[0],
      formattedAddress: v.formattedAddress,
      vehiclePlate: v.vehiclePlate,
    }));
  }

  @MessagePattern('vehicle:get-host-id')
  async getHostId(@Payload() vehicleId: number) {
    const vehicle = await this.vehicleRepo.findOneBy({ id: vehicleId });
    if (!vehicle) throw new NotFoundException('Araç bulunamadı.');
    return vehicle.userId; 
  }
}