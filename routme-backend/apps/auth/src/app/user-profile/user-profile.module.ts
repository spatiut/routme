import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserProfileController } from './user-profile.controller';
import { UserProfileService } from './user-profile.service';
import { User } from '../entities/user.entity';
import { HostProfile } from '../entities/host.entity';
import { RenterProfile } from '../entities/renter.entity';
import { RefreshToken } from '../entities/refresh-token.entity';
import { PolicyVersion } from '../entities/policy-version.entity';
import { UserPolicyAgreement } from '../entities/user-policy-agreement.entity';
import { PolicyService } from '../policy/policy.service';
import { LoggerService } from '../../lib/logger/logger.service';
@Module({
  imports: [
    TypeOrmModule.forFeature([User, HostProfile, RenterProfile, RefreshToken, PolicyVersion, UserPolicyAgreement]),
  ],
  controllers: [UserProfileController],
  providers: [UserProfileService, PolicyService, LoggerService],
})
export class UserProfileModule {}