import { Injectable, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { PolicyVersion } from '../entities/policy-version.entity';
import { UserPolicyAgreement } from '../entities/user-policy-agreement.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { LoggerService } from '../../lib/logger/logger.service';
@Injectable()
export class PolicyService {
  constructor(
    @InjectRepository(PolicyVersion)
    private readonly policyVersionRepo: Repository<PolicyVersion>,
    @InjectRepository(UserPolicyAgreement)
    private readonly userPolicyAgreementRepository: Repository<UserPolicyAgreement>,
    private readonly logger: LoggerService,
  ) {}

  async getLatestPolicy() {
    const result = await this.policyVersionRepo.find({
      order: { createdAt: 'DESC' },
      take: 1,
    });
  
    return result[0] || null;
  }

  async hasUserAgreedLatestPolicy(userId: string): Promise<boolean> {
    const latest = await this.getLatestPolicy();
    this.logger.log(`[POLICY CHECK]: ${JSON.stringify({
      userId,
      latestPolicyId: latest?.id,
    })}`);
    if (!latest) return true;
  
    const agreement = await this.userPolicyAgreementRepository.findOneBy({
      userId: Number(userId),
      policyVersionId: latest.id,
    });
  
    return !!agreement;
  }

  async acceptLatestPolicy(userId: string) {
    const latest = await this.getLatestPolicy();
    if (!latest) throw new NotFoundException('En güncel politika bulunamadı.');

    await this.userPolicyAgreementRepository.save({
      user: { id: parseInt(userId) },
      policy: latest,
      agreedAt: new Date(),
    });
  }
}