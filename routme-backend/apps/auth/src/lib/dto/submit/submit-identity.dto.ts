import { IsString } from "class-validator";

export class SubmitIdentityDto {
    @IsString()
    nationalIdentityPhotoFrontUrl!: string;
  
    @IsString()
    nationalIdentityPhotoBackUrl!: string;
  }