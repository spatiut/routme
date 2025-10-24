import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { RefreshToken } from '../entities/refresh-token.entity';

@Injectable()
export class RefreshTokenCleanerService {
  constructor(
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepo: Repository<RefreshToken>,
  ) {}

  @Cron('0 3 * * *') // Her gece saat 03:00'te
  async handleCron() {
    const now = new Date();
    const result = await this.refreshTokenRepo.delete({
      expiresAt: LessThan(now),
    });
    console.log(`🧹 Expired refresh token cleanup done. Deleted ${result.affected} token(s).`);
  }
}