import { IsString } from "class-validator";

export class SubmitDriverLicenseDto {
    @IsString()
    driverLicenseFrontImageUrl!: string;
  
    @IsString()
    driverLicenseBackImageUrl!: string;
  }