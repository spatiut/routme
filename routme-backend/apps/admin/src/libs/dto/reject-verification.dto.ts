import { IsNotEmpty } from 'class-validator';

export class RejectVerificationDto {
  @IsNotEmpty()
  reason!: string;
}