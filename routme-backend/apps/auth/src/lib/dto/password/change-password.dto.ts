import { IsString, MinLength, IsNumber } from 'class-validator';

export class ChangePasswordDto {
  @IsNumber()
  userId!: number;

  @IsString()
  oldPassword!: string;

  @IsString()
  @MinLength(6, { message: 'Yeni şifre en az 6 karakter olmalıdır.' })
  newPassword!: string;
}