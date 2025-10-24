import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { RefreshToken } from '../entities/refresh-token.entity';
import { LoggerService } from '../../lib/logger/logger.service';
@Injectable()
export class RefreshTokenCleanerService {
  constructor(
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepo: Repository<RefreshToken>,
    private readonly logger: LoggerService,
  ) {}

  @Cron('0 3 * * *') // Her gece saat 03:00'te
  async handleCron() {
    const now = new Date();
    const result = await this.refreshTokenRepo.delete({
      expiresAt: LessThan(now),
    });
    this.logger.log(`🧹 Expired refresh token cleanup done. Deleted ${result.affected} token(s).`);
  }
}