import { IsNotEmpty, IsNumber, IsDateString, IsOptional, IsString, IsEnum } from 'class-validator';

export enum InsuranceOption {
  BASIC = 'basic',
  EXTENDED = 'extended',
  FULL = 'full',
}

export class CreateBookingDto {
  @IsNumber()
  @IsNotEmpty()
  vehicleId!: number;

  @IsDateString()
  @IsNotEmpty()
  startDate!: string;

  @IsDateString()
  @IsNotEmpty()
  endDate!: string;

  @IsString()
  @IsNotEmpty()
  startTime!: string;

  @IsString()
  @IsNotEmpty()
  endTime!: string;

  @IsEnum(InsuranceOption)
  insuranceOption!: InsuranceOption;

  @IsOptional()
  @IsString()
  pickupLocation?: string;

  @IsOptional()
  @IsString()
  dropoffLocation?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

/*
@IsOptional()
@IsString()
pickupLocation?: string;

@IsOptional()
@IsString()
dropoffLocation?: string;
*/