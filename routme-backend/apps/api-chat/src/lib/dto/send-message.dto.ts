import { IsString } from 'class-validator';

export class SendMessageDto {
  @IsString()
  bookingId!: string;

  @IsString()
  text!: string;
}