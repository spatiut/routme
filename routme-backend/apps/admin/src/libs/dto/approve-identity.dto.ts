import { Transform } from "class-transformer";
import { IsIn, IsDateString, IsString, IsNotEmpty, IsOptional } from "class-validator";

export class ApproveIdentityDto {
    @IsString()
    @IsNotEmpty()
    identitySerialNumber!: string;
  
    @IsString()
    @IsNotEmpty()
    nationalIdentityNumber!: string;
  
    @IsOptional()
    @Transform(({ value }) => (value === '' ? undefined : value))
    @IsDateString()
    dateOfBirth?: string;
  
    @IsOptional()
    @IsIn(['male', 'female', 'other'])
    gender!: 'male' | 'female' | 'other';
  }