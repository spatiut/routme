import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review } from '../entities/review.entity';

@Injectable()
export class ReviewService {
  constructor(
    @InjectRepository(Review)
    private readonly reviewRepo: Repository<Review>,
  ) {}

  async getReviewsByHostId(hostId: number) {
    return this.reviewRepo.find({
      where: { hostId },
      order: { createdAt: 'DESC' },
    });
  }

  async getAverageRatingByHostId(hostId: number) {
    const { average } = await this.reviewRepo
      .createQueryBuilder('review')
      .select('AVG(review.rating)', 'average')
      .where('review.hostId = :hostId', { hostId })
      .getRawOne();

    return {
      hostId,
      average: parseFloat(average || '0'),
    };
  }
}