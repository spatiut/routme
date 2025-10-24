import { IsString, IsOptional, IsNumber, Min, Max, IsBoolean } from 'class-validator';

export class GetArchivedConversationsDto {
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 50;

  @IsOptional()
  @IsNumber()
  @Min(0)
  offset?: number = 0;
}

export class ViewConversationDetailsDto {
  @IsString()
  bookingId!: string;
}

export class DecryptConversationDto {
  @IsString()
  bookingId!: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class RestoreConversationDto {
  @IsString()
  bookingId!: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class CleanupArchivedConversationsDto {
  @IsOptional()
  @IsNumber()
  @Min(30)
  @Max(3650) // Max 10 years
  daysOld?: number = 365;

  @IsOptional()
  @IsBoolean()
  confirmPermanentDeletion?: boolean = false;
} 