import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { User } from '../entities/user.entity';
import { LoggerService } from '../../lib/logger/logger.service';

@Injectable()
export class AuthCleanupService {

  constructor(
    private readonly logger: LoggerService,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async removeExpiredUnverifiedUsers() {
    const now = new Date(Date.now() - 1000);

    const expiredUsers = await this.userRepo.find({
      where: {
        isVerified: false,
        verifyTokenExpires: LessThan(now),
      },
    });

    if (expiredUsers.length > 0) {
      await this.userRepo.remove(expiredUsers);
      this.logger.log(`🧹 ${expiredUsers.length} doğrulanmamış kullanıcı silindi.`);
    }
  }
}