import { IsString, IsNumber, IsOptional, IsArray, IsDateString } from 'class-validator';

export class CreateVehicleDto {
  @IsString()
  brand!: string;
  @IsString()
  model!: string;
  @IsNumber()
  year!: number;
  @IsString()
  color!: string;
  @IsNumber()
  pricePerDay!: number;

  @IsString()
  vehiclePlate!: string;

  @IsDateString()
  availableFromDate!: string;
  @IsString()
  availableFromTime!: string;
  @IsDateString()
  availableUntilDate!: string;
  @IsString()
  availableUntilTime!: string;

  @IsString()
  locationCity!: string;
  @IsString()
  locationDistrict!: string;
  @IsOptional()
  @IsString()
  locationNeighborhood?: string;
  @IsString()
  formattedAddress!: string;
  @IsString()
  postalCode!: string;
  
  @IsNumber()
  latitude!: number;
  @IsNumber()
  longitude!: number;

  @IsOptional()
  @IsArray()
  imageUrls?: string[];
  @IsOptional()
  @IsNumber()
  mileage?: number;
  @IsOptional()
  @IsString()
  fuelType?: 'diesel' | 'gasoline' | 'electric' | 'hybrid';
  @IsOptional()
  @IsString()
  gearType?: 'manual' | 'automatic';
  @IsOptional()
  @IsNumber()
  seatCount?: number;
  @IsOptional()
  @IsString()
  description?: string;
}
