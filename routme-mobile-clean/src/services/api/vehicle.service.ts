import { ApiClient } from './client';
import {
  Vehicle,
  Location,
  PaginatedResponse,
  ApiResponse,
  VehicleType,
  Review,
} from './types';

export interface VehicleSearchParams {
  city?: string;
  district?: string;
  neighborhood?: string;
  latitude?: string;
  longitude?: string;
  pickupDate?: string;
  pickupTime?: string;
  dropoffDate?: string;
  dropoffTime?: string;
  placeId?: string;
  minPrice?: string;
  maxPrice?: string;
  seatCount?: string;
  gearType?: string;
  fuelType?: string;
}

export class VehicleService {
  private static instance: VehicleService;
  private readonly client: ApiClient;

  private constructor(client: ApiClient) {
    this.client = client;
    console.log('VehicleService initialized with baseURL:', (client as any).defaults?.baseURL);
  }

  public static getInstance(client: ApiClient): VehicleService {
    if (!VehicleService.instance) {
      VehicleService.instance = new VehicleService(client);
    }
    return VehicleService.instance;
  }

  public async getVehicles(params?: VehicleSearchParams): Promise<PaginatedResponse<Vehicle>> {
    const vehicles = await this.client.get<Vehicle[]>('vehicles/search', {
      params,
    });
  
    // The backend returns an array of vehicles directly
    return {
      data: vehicles || [],
      total: vehicles?.length || 0,
      page: 1,
      limit: vehicles?.length || 0,
      status: 200,
      message: 'Success'
    };
  }

  public async getVehicleById(id: number): Promise<Vehicle> {
    const response = await this.client.get<Vehicle>(`vehicles/${id}`);
    return response;
  }

  public async createVehicle(vehicleData: Partial<Vehicle>): Promise<Vehicle> {
    const response = await this.client.post<Vehicle>('vehicles', vehicleData);
    return response;
  }

  public async updateVehicle(id: string, data: Partial<Vehicle>): Promise<Vehicle> {
    const response = await this.client.patch<Vehicle>(`/vehicle/${id}`, data);
    return response;
  }

  public async deleteVehicle(id: string): Promise<void> {
    await this.client.delete(`vehicles/${id}`);
  }

  public async uploadVehicleImage(id: string, image: File): Promise<Vehicle> {
    const formData = new FormData();
    formData.append('image', image);

    const response = await this.client.post<Vehicle>(`vehicles/${id}/images`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response;
  }

  public async getMyVehicles(): Promise<Vehicle[]> {
    const response = await this.client.get<Vehicle[]>('vehicles/my-vehicles');
    return response;
  }

  public async getNearbyVehicles(location: Location, radius: number): Promise<Vehicle[]> {
    const response = await this.client.get<Vehicle[]>('vehicles/nearby', {
      params: {
        latitude: location.lat,
        longitude: location.lng,
        radius,
      },
    });
    return response;
  }

  public async searchVehicles(params?: VehicleSearchParams): Promise<PaginatedResponse<Vehicle>> {
    console.log('Searching vehicles with params:', params);
    const response = await this.client.get<Vehicle[]>('vehicles/search', {
      params,
    });
  
    return {
      data: response || [],
      total: response?.length || 0,
      page: 1,
      limit: response?.length || 0,
      status: 200,
      message: 'Success'
    };
  }

  public async uploadVehicleImages(files: FormData): Promise<{ imageUrls: string[] }> {
    const response = await this.client.post<{ imageUrls: string[] }>('vehicles/upload-image', files, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  
    return response; 
  }

  /*
  public async getVehicleStats(id: string): Promise<{
    totalBookings: number;
    totalRevenue: number;
    averageRating: number;
    occupancyRate: number;
  }> {
    const response = await this.client.get(`/vehicles/${id}/stats`);
    return response as {
      totalBookings: number;
      totalRevenue: number;
      averageRating: number;
      occupancyRate: number;
    };
  }

  public async getPopularVehicles(): Promise<Vehicle[]> {
    const response = await this.client.get<Vehicle[]>('vehicles/popular');
    return response;
  }

  public async getRecommendedVehicles(): Promise<Vehicle[]> {
    const response = await this.client.get<Vehicle[]>('vehicles/recommended');
    return response;
  }

  public async getVehicleReviews(id: string): Promise<PaginatedResponse<Review>> {
    const response = await this.client.get<PaginatedResponse<Review>>(`vehicles/${id}/reviews`);
    return response;
  }

  public async updateVehicleAvailability(id: string, isAvailable: boolean): Promise<Vehicle> {
    const response = await this.client.patch<Vehicle>(`vehicles/${id}/availability`, {
      isAvailable,
    });
    return response;
  }

  public async deleteVehicleImage(id: string, imageUrl: string): Promise<Vehicle> {
    const response = await this.client.delete<Vehicle>(`vehicles/${id}/images`, {
      data: { imageUrl },
    });
    return response;
  }
  */
} 