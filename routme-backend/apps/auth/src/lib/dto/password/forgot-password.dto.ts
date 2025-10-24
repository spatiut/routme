import { IsEmail, IsNotEmpty } from 'class-validator';

export class ForgotPasswordDto {
    @IsEmail({}, { message: 'Geçerli bir e-posta adresi girin.' })
    @IsNotEmpty()
    email!: string;
  }