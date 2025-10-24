import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PasswordResetLog } from './password-reset-log.entity';

@Injectable()
export class PasswordResetLogService {
  constructor(
    @InjectRepository(PasswordResetLog)
    private readonly passwordResetLogRepo: Repository<PasswordResetLog>,
  ) {}

  async create(userId: number, ipAddress: string, userAgent: string) {
    const log = this.passwordResetLogRepo.create({
      userId,
      ipAddress,
      userAgent,
    });
    await this.passwordResetLogRepo.save(log);
  }
}