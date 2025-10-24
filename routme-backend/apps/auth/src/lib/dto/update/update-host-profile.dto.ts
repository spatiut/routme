
import { IsString } from 'class-validator';

export class UpdateHostProfileDto {
  @IsString()
  profilePhotoUrl!: string;

  @IsString()
  hostName!: string;
}