import { IsString } from 'class-validator';

export class UpdateAddressDto {
  @IsString()
  country!: string;

  @IsString()
  city!: string;

  @IsString()
  district!: string;

  @IsString()
  fullAddress!: string;

  @IsString()
  postalCode!: string;
}