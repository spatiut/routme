import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review } from '../entities/review.entity';

@Controller()
export class ReviewMessageController {
  constructor(
    @InjectRepository(Review)
    private readonly reviewRepo: Repository<Review>,
  ) {}

  @MessagePattern('review:create')
    async createReview(@Payload() data: any) {
    const {
        bookingId,
        renterId,
        renterFullName,
        renterEmail,
        hostId,
        hostFullName,
        hostEmail,
        rating,
        comment,
    } = data;

    const review = this.reviewRepo.create({
        bookingId,
        renterId,
        renterFullName,
        renterEmail,
        hostId,
        hostFullName,
        hostEmail,
        rating,
        comment,
    });

    await this.reviewRepo.save(review);

    return { success: true, message: 'Değerlendirme kaydedildi.' };
    }

    @MessagePattern('review:get-for-host')
    async getReviewsForHost(@Payload() hostId: number) {
        const reviews = await this.reviewRepo.find({
        where: { hostId },
        order: { createdAt: 'DESC' },
        });

        return reviews;
    }
}