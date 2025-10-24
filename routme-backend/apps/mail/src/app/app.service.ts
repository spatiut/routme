import { Injectable, Logger } from '@nestjs/common';
import { Resend } from 'resend';
import { ConfigService } from '@nestjs/config';
import { MailTemplate } from './dto/send-mail.dto';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly resend: Resend;

  constructor(private config: ConfigService) {
    this.resend = new Resend(this.config.get('RESEND_API_KEY'));
  }

  async sendEmail(to: string, subject: string, html: string) {
    try {
      await this.resend.emails.send({
        from: this.config.get('RESEND_FROM') || 'Routme <noreply@routme.com>',
        to,
        subject,
        html,
      });
      this.logger.log(`📨 Mail gönderildi: ${to}`);
      return { success: true }; // ✅ return eklendi
    } catch (error) {
      this.logger.error('❌ Mail gönderimi başarısız:', error);
      throw error;
    }
  }

  async buildHtml(template: MailTemplate, payload: Record<string, any>): Promise<string> {
    const templatePath = path.join(
      process.cwd(),
      'apps/mail/src/app/templates', // ← senin gerçek klasörün bu
      `${template}.html`
    );
  
    const raw = fs.readFileSync(templatePath, 'utf8');
  
    return raw.replace(/\{\{(\w+)\}\}/g, (_, key) => payload[key] || '');
  }

  getSubject(template: MailTemplate): string {
    switch (template) {
      case MailTemplate.VERIFICATION_LINK:
        return 'Hesabınızı Doğrulayın';
      case MailTemplate.PASSWORD_RESET_LINK:
        return 'Şifre Sıfırlama Kodunuz';
      case MailTemplate.ACCOUNT_UPDATED:
        return 'Hesabınız Güncellendi';
      case MailTemplate.APPLICATION_RECEIVED:
        return 'Başvurunuz Alındı';
      case MailTemplate.IDENTITY_APPROVED:
        return 'Kimlik Doğrulaması Onaylandı';
      case MailTemplate.BOOKING_CREATED:
        return 'Rezervasyon Oluşturuldu';
      default:
        return 'Routme Bildirimi';
    }
  }
}