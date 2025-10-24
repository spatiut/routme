import { ApiClient } from './client';
import {
  Review,
  Vehicle,
  User,
  PaginatedResponse,
} from './types';

export interface CreateReviewRequest {
  bookingId: string;
  rating: number;
  comment: string;
}

export interface ReviewSearchParams {
  minRating?: number;
  maxRating?: number;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
  sortBy?: 'rating' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

export class ReviewService {
  private static instance: ReviewService;
  private readonly client: ApiClient;

  private constructor(client: ApiClient) {
    this.client = client;
  }

  public static getInstance(client: ApiClient): ReviewService {
    if (!ReviewService.instance) {
      ReviewService.instance = new ReviewService(client);
    }
    return ReviewService.instance;
  }

  public async createReview(data: CreateReviewRequest): Promise<Review> {
    const response = await this.client.post<Review>('/reviews', data);
    return response;
  }

  public async getReviewById(id: string): Promise<Review> {
    const response = await this.client.get<Review>(`/reviews/${id}`);
    return response;
  }

  public async updateReview(id: string, data: Partial<CreateReviewRequest>): Promise<Review> {
    const response = await this.client.put<Review>(`/reviews/${id}`, data);
    return response;
  }

  public async deleteReview(id: string): Promise<void> {
    await this.client.delete(`/reviews/${id}`);
  }

  public async getVehicleReviews(vehicleId: string, params?: ReviewSearchParams): Promise<PaginatedResponse<Review>> {
    const response = await this.client.get<PaginatedResponse<Review>>(`/reviews/vehicle/${vehicleId}`, {
      params,
    });
    return response;
  }

  public async getUserReviews(userId: string, params?: ReviewSearchParams): Promise<PaginatedResponse<Review>> {
    const response = await this.client.get<PaginatedResponse<Review>>(`/reviews/user/${userId}`, {
      params,
    });
    return response;
  }

  public async getMyReviews(params?: ReviewSearchParams): Promise<PaginatedResponse<Review>> {
    const response = await this.client.get<PaginatedResponse<Review>>('/reviews/my-reviews', {
      params,
    });
    return response;
  }

  public async getRecentReviews(limit: number = 10): Promise<Review[]> {
    const response = await this.client.get<Review[]>('/reviews/recent', {
      params: { limit },
    });
    return response;
  }

  public async getTopRatedReviews(limit: number = 10): Promise<Review[]> {
    const response = await this.client.get<Review[]>('/reviews/top-rated', {
      params: { limit },
    });
    return response;
  }

  public async getVehicleRatingStats(vehicleId: string): Promise<{
    averageRating: number;
    totalReviews: number;
    ratingDistribution: Record<number, number>;
  }> {
    const response = await this.client.get(`/reviews/vehicle/${vehicleId}/stats`);
    return response as {
      averageRating: number;
      totalReviews: number;
      ratingDistribution: Record<number, number>;
    };
  }

  public async getUserRatingStats(userId: string): Promise<{
    averageRating: number;
    totalReviews: number;
    ratingDistribution: Record<number, number>;
  }> {
    const response = await this.client.get(`/reviews/user/${userId}/stats`);
    return response as {
      averageRating: number;
      totalReviews: number;
      ratingDistribution: Record<number, number>;
    };
  }

  public async reportReview(id: string, reason: string): Promise<void> {
    await this.client.post(`/reviews/${id}/report`, { reason });
  }

  public async likeReview(id: string): Promise<Review> {
    const response = await this.client.post<Review>(`/reviews/${id}/like`);
    return response;
  }

  public async unlikeReview(id: string): Promise<Review> {
    const response = await this.client.delete<Review>(`/reviews/${id}/like`);
    return response;
  }

  public async getReviewLikes(id: string): Promise<User[]> {
    const response = await this.client.get<User[]>(`/reviews/${id}/likes`);
    return response;
  }

  public async searchReviews(query: string): Promise<Review[]> {
    const response = await this.client.get<Review[]>('/reviews/search', {
      params: { query },
    });
    return response;
  }
} 