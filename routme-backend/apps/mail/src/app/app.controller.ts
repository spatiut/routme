import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { MailService } from './app.service';
import { SendMailDto } from './dto/send-mail.dto';

@Controller()
export class MailController {
  constructor(private readonly mailService: MailService) {}

  @MessagePattern('mail:send')
  async handleSendMail(@Payload() data: SendMailDto) {
    const html = await this.mailService.buildHtml(data.template, data.payload);
    const subject = this.mailService.getSubject(data.template);
    return this.mailService.sendEmail(data.to, subject, html);
  }
}
