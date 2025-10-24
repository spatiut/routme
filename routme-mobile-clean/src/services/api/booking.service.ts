import { ApiClient } from './client';
import {
  Booking,
  Vehicle,
  User,
  PaginatedResponse,
  BookingStatus,
  PaymentStatus,
} from './types';

export interface CreateBookingRequest {
  vehicleId: number;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  insuranceOption: 'basic' | 'extended' | 'full';
  pickupLocation?: string;
  dropoffLocation?: string;
  notes?: string;
}

export interface BookingSearchParams {
  status?: BookingStatus;
  paymentStatus?: PaymentStatus;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
  sortBy?: 'startTime' | 'endTime' | 'totalPrice';
  sortOrder?: 'asc' | 'desc';
}

export class BookingService {
  private static instance: BookingService;
  private readonly client: ApiClient;

  private constructor(client: ApiClient) {
    this.client = client;
  }

  public static getInstance(client: ApiClient): BookingService {
    if (!BookingService.instance) {
      BookingService.instance = new BookingService(client);
    }
    return BookingService.instance;
  }

  public async createBooking(data: CreateBookingRequest): Promise<Booking> {
    const response = await this.client.post<Booking>('/bookings', data);
    return response;
  }

  public async getVehicleBookings(vehicleId: string, params?: BookingSearchParams): Promise<PaginatedResponse<Booking>> {
    const response = await this.client.get<PaginatedResponse<Booking>>(`/bookings/vehicle/${vehicleId}/bookings`, {
      params,
    });
    return response;
  }

  public async cancelBooking(id: string, reason: string): Promise<Booking> {
    const response = await this.client.post<Booking>(`/bookings/${id}/cancel`, { reason });
    return response;
  }

  public async completeBooking(id: string): Promise<Booking> {
    const response = await this.client.post<Booking>(`/bookings/${id}/complete`);
    return response;
  }

  public async processPayment(id: string, paymentMethod: 'CARD' | 'CASH'): Promise<Booking> {
    const response = await this.client.post<Booking>(`/bookings/${id}/payment`, { paymentMethod });
    return response;
  }

  public async getHostActiveBookings(): Promise<Booking[]> {
    const response = await this.client.get<Booking[]>('/bookings/host-bookings/active');
    return response;
  }

  public async getHostHistoryBookings(): Promise<Booking[]> {
    const response = await this.client.get<Booking[]>('/bookings/host-bookings/history');
    return response;
  }

  public async getRenterActiveBookings(): Promise<Booking[]> {
    const response = await this.client.get<Booking[]>('/bookings/renter-bookings/active');
    return response;
  }

  public async getRenterHistoryBookings(): Promise<Booking[]> {
    const response = await this.client.get<Booking[]>('/bookings/renter-bookings/history');
    return response;
  }

  public async createReview(bookingId: string, rating: number, comment?: string): Promise<void> {
    await this.client.post('/bookings/review', {
      bookingId,
      rating,
      comment,
    });
  }

  public async pickupByHost(bookingId: string): Promise<void> {
    await this.client.patch(`/bookings/${bookingId}/pickup/host`);
  }

  public async pickupByRenter(bookingId: string): Promise<void> {
    await this.client.patch(`/bookings/${bookingId}/pickup/renter`);
  }

  async approveBooking(bookingId: string): Promise<void> {
    await this.client.patch(`/bookings/${bookingId}/accept`);
  }

  async rejectBooking(bookingId: string, reason: string): Promise<void> {
    await this.client.patch(`/bookings/${bookingId}/reject`, { reason });
  }

  /*
  public async getBookingById(id: string): Promise<Booking> {
    const response = await this.client.get<Booking>(`/bookings/${id}`);
    return response;
  }

  public async getMyBookings(params?: BookingSearchParams): Promise<PaginatedResponse<Booking>> {
    const response = await this.client.get<PaginatedResponse<Booking>>('/bookings/my-bookings', {
      params,
    });
    return response;
  }

  public async updateBookingStatus(id: string, status: BookingStatus): Promise<Booking> {
    const response = await this.client.patch<Booking>(`/bookings/${id}/status`, { status });
    return response;
  }

  public async getBookingPaymentStatus(id: string): Promise<PaymentStatus> {
    const response = await this.client.get<{ status: PaymentStatus }>(`/bookings/${id}/payment-status`);
    return response.status;
  }

  public async getBookingHistory(id: string): Promise<{
    statusChanges: Array<{ status: BookingStatus; timestamp: string; reason?: string }>;
    paymentHistory: Array<{ status: PaymentStatus; timestamp: string; amount: number }>;
  }> {
    const response = await this.client.get(`/bookings/${id}/history`);
    return response as {
      statusChanges: Array<{ status: BookingStatus; timestamp: string; reason?: string }>;
      paymentHistory: Array<{ status: PaymentStatus; timestamp: string; amount: number }>;
    };
  }

  public async getUpcomingBookings(): Promise<Booking[]> {
    const response = await this.client.get<Booking[]>('/bookings/upcoming');
    return response;
  }

  public async getPastBookings(): Promise<Booking[]> {
    const response = await this.client.get<Booking[]>('/bookings/past');
    return response;
  }

  public async getBookingStats(): Promise<{
    totalBookings: number;
    activeBookings: number;
    completedBookings: number;
    cancelledBookings: number;
    totalSpent: number;
  }> {
    const response = await this.client.get('/bookings/stats');
    return response as {
      totalBookings: number;
      activeBookings: number;
      completedBookings: number;
      cancelledBookings: number;
      totalSpent: number;
    };
  }

   public async checkVehicleAvailability(vehicleId: string, startTime: string, endTime: string): Promise<{
    isAvailable: boolean;
    conflictingBookings?: Booking[];
  }> {
    const response = await this.client.get(`/bookings/check-availability`, {
      params: {
        vehicleId,
        startTime,
        endTime,
      },
    });
    return response as {
      isAvailable: boolean;
      conflictingBookings?: Booking[];
    };
  }

  */
} 