import { IsString, IsNotEmpty, IsIn, IsDateString, IsOptional } from "class-validator";

export class ApproveDriverLicenseDto {
    @IsString()
    @IsNotEmpty()
    driverLicenseNumber!: string;
  
    @IsString()
    @IsNotEmpty()
    nationalIdentityNumber!: string;
  
    @IsDateString()
    driverLicenseIssueDate!: string;
  
    @IsOptional()
    @IsDateString()
    dateOfBirth!: string;
  
    @IsOptional()
    @IsIn(['male', 'female', 'other'])
    gender!: 'male' | 'female' | 'other';
  }