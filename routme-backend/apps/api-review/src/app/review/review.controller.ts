import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ReviewService } from './review.service';

@Controller('reviews')
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}

  // 🔹 1. Belirli bir hosta ait tüm review'ları getir
  @Get('/host/:hostId')
  async getReviewsForHost(@Param('hostId', ParseIntPipe) hostId: number) {
    return this.reviewService.getReviewsByHostId(hostId);
  }

  // 🔹 2. Ortalama puan
  @Get('/host/:hostId/average')
  async getAverageRating(@Param('hostId', ParseIntPipe) hostId: number) {
    return this.reviewService.getAverageRatingByHostId(hostId);
  }
}