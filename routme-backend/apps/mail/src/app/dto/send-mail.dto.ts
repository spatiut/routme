import { IsEmail, IsString, IsEnum, IsObject, IsOptional } from 'class-validator';

export enum MailTemplate {
    VERIFICATION_LINK = 'verification-link',
    PASSWORD_RESET_LINK = 'password-reset-link',
    ACCOUNT_UPDATED = 'account-updated',
    APPLICATION_RECEIVED = 'application-received',
    IDENTITY_APPROVED = 'identity-approved',
    BOOKING_CREATED = 'booking-created',
  }

export class SendMailDto {
  @IsEmail()
  to!: string;

  @IsEnum(MailTemplate)
  template!: MailTemplate;

  @IsObject()
  payload!: Record<string, any>;

  @IsOptional()
  @IsString()
  subject?: string;
}