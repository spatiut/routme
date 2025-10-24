import { Controller, Post, Get, Body, UseGuards, Req, Delete, Param, Patch, Query, ParseIntPipe, UseInterceptors, BadRequestException, UploadedFiles } from '@nestjs/common';
import { VehicleService } from './vehicle.service';
import { Vehicle } from '../entities/vehicle.entity';
import { HostGuard } from '../../lib/guards/host.guard';
import { JwtAuthGuard } from '../../lib/jwt/jwt-auth.guard';
import type { AuthenticatedRequest } from '../../lib/types/authenticated-request';
import { CreateVehicleDto } from '../../lib/dto/create-vehicle.dto';
import { UpdateVehicleDto } from '../../lib/dto/update-vehicle.dto';
import { SearchVehicleQueryDto } from '../../lib/dto/searc-vehicle.dto';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';
import { JwtOptionalGuard } from '../../lib/jwt/jwt-optional.guard';
import { Logger } from '@nestjs/common';
@Controller('vehicles')
export class VehicleController {
  private readonly logger = new Logger(VehicleController.name);
  constructor(private readonly vehicleService: VehicleService) {}

  @UseGuards(JwtAuthGuard, HostGuard)
  @Post()
  async create(@Body() dto: CreateVehicleDto, @Req() req: AuthenticatedRequest): Promise<Vehicle> {
    return this.vehicleService.createVehicle(dto, req.user.sub);
  }

  @UseGuards(JwtAuthGuard, HostGuard)
  @Get('my-vehicles')
  async getMyVehicles(@Req() req: AuthenticatedRequest): Promise<Vehicle[]> {
    return this.vehicleService.getVehiclesByUserId(req.user.sub);
  }

  @Get()
  async getAll(): Promise<Vehicle[]> {
    return this.vehicleService.getAllVehicles();
  }

  @Get('search')
  async searchVehicles(
    @Query() query: SearchVehicleQueryDto
  ): Promise<Vehicle[]> {
    return this.vehicleService.searchVehicles(query);
  }

  @UseGuards(JwtAuthGuard, HostGuard)
  @Delete(':id')
  async deleteVehicle(@Param('id') id: number, @Req() req: AuthenticatedRequest) {
    return this.vehicleService.deleteVehicle(id, req.user.sub);
  }

  @UseGuards(JwtAuthGuard, HostGuard)
  @Patch(':id')
  async updateVehicle(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateVehicleDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<Vehicle> {
    return this.vehicleService.updateVehicle(id, dto, req.user.sub);
  }

  @Get(':id')
  async getVehicleById(@Param('id', ParseIntPipe) id: number): Promise<Vehicle> {
    return this.vehicleService.findById(id);
  }

  @UseGuards(JwtAuthGuard, HostGuard)
  @Post('upload-image')
  @UseInterceptors(AnyFilesInterceptor())
  async uploadVehicleImages(
    @Req() req: AuthenticatedRequest,
    @UploadedFiles() files: Array<{ buffer: Buffer; originalname: string }>
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('En az 1 görsel dosyası yüklenmelidir.');
    }
  
    const imageUrls = await this.vehicleService.uploadMultipleVehicleImages(req.user.sub, files);
  
    // Güvenlik kontrolü
    if (!Array.isArray(imageUrls) || imageUrls.some(url => typeof url !== 'string')) {
      throw new BadRequestException('Geçersiz görsel URL dizisi.');
    }
  
    return { imageUrls }; // ✅ Mobil & web için kullanılabilir format
  }

  @UseGuards(JwtOptionalGuard) // login şartı olmadan çalışabilsin
  @Patch(':id/increment-view')
  incrementView(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request,
  ) {
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    return this.vehicleService.incrementViewOncePerIp(id, String(ip));
  }

  @Get('test-availability/:vehicleId')
  async testAvailability(
    @Param('vehicleId') vehicleId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    this.logger.log(`🧪 Testing availability for vehicle ${vehicleId} | startDate=${startDate}, endDate=${endDate}`);
    
    const isAvailable = await this.vehicleService['checkVehicleAvailability'](
      parseInt(vehicleId),
      startDate,
      endDate
    );
    
    return {
      vehicleId: parseInt(vehicleId),
      startDate,
      endDate,
      isAvailable,
      timestamp: new Date().toISOString()
    };
  }

}
