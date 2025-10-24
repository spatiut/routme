import { IsString } from "class-validator";

export class UpdateRenterProfilePhotoDto {
    @IsString()
    profilePhotoUrl!: string;
  }