import { AxiosRequestConfig } from 'axios';

// Base Types
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  status: number;
  message: string;
}

export interface ApiError {
  message: string;
  status: number;
  errors?: Record<string, string[]>;
}

// Auth Types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  isPolicyAccepted: boolean;
}

export interface AuthResponse {
  token: string;
  refreshToken: string;
  refreshTokenId: number;
  user: User;
}

export interface ApiAuthResponse {
  access_token: string;
  refresh_token: string;
  refresh_token_id: string;
  user: User;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface RefreshTokenRequest {
  refresh_token: string;
  refresh_token_id: number;
}

// User Types
export interface User {
  id: number;
  email: string;
  firstName: string;
  middleName?: string | null;
  lastName: string;
  phoneNumber: string;
  role: 'user' | 'admin' | 'superadmin';
  isVerified: boolean;
  isHost: boolean;
  isRenter: boolean;
  isIdentityVerified: boolean;
  isLicenceVerified: boolean;
  country?: string;
  city?: string;
  address?: string;
  profilePhoto?: string;
  renterProfile?: {
    licenseStatus: 'pending' | 'approved' | 'rejected';
    profilePhotoUrl?: string;
  };
  hostProfile?: {
    identityStatus: 'pending' | 'approved' | 'rejected';
    profilePhotoUrl?: string;
    hostName?: string;
  };
}

export enum UserRole {
  USER = 'USER',
  ADMIN = 'ADMIN',
  VEHICLE_OWNER = 'VEHICLE_OWNER'
}

// Vehicle Types
export interface Host {
  hostName: string;
  profilePhotoUrl?: string;
}

export interface Vehicle {
  id: number;
  brand: string;
  model: string;
  year: number;
  pricePerDay: number;
  seatCount: number;
  gearType: string;
  fuelType: string;
  imageUrls: string[];
  description?: string;
  features?: string[];
  formattedAddress?: string;
  locationCity?: string;
  locationDistrict?: string;
  locationNeighborhood?: string;
  latitude?: number;
  longitude?: number;
  color?: string;
  mileage?: number;
  vehiclePlate?: string;
  isPublished?: boolean;
  availableFromDate?: string;
  availableFromTime?: string;
  availableUntilDate?: string;
  availableUntilTime?: string;
  averageRating?: string;
  reviewCount?: number;
  totalBookings?: number;
  totalVehicleEarnings?: number;
  totalViews?: number;
  userId: number;
  host?: Host;
  createdAt: string;
  updatedAt: string;
}

export enum VehicleType {
  CAR = 'CAR',
  MOTORCYCLE = 'MOTORCYCLE',
  BICYCLE = 'BICYCLE',
  SCOOTER = 'SCOOTER'
}

export interface Location {
  lat: number;
  lng: number;
}

// Booking Types
export interface Booking {
  id: string;
  bookingCode: string;
  vehicleId: number;
  vehicleBrand: string;
  vehicleModel: string;
  vehiclePlate: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  totalPrice: string;
  status: 'pending' | 'approved' | 'cancelled' | 'rejected';
  isPaid: boolean;
  paymentDate: string | null;
  pickupLocation?: string;
  dropoffLocation?: string;
  notes?: string;
  cancelReason?: string | null;
  hostRejectReason?: string | null;
  createdAt: string;
  updatedAt: string;
  userId: number;
  hostFullName: string;
  hostProfilePhotoUrl?: string;
  isInsured: boolean;
  insurancePolicyId?: string;
  insuranceProvider?: string;
  insuranceNote?: string;
  isPickedUpByHost: boolean;
  isPickedUpByRenter: boolean;
  isReturnedByHost: boolean;
  isReturnedByRenter: boolean;
  wasLateReturn: boolean;
  delayInHours?: number | null;
  rating?: number | null;
  reviewGiven: boolean;
}

export enum BookingStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED'
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  REFUNDED = 'REFUNDED',
  FAILED = 'FAILED'
}

// Review Types
export interface Review {
  id: string;
  booking: Booking;
  user: User;
  vehicle: Vehicle;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
}

// Chat Types
export interface Chat {
  id: string;
  participants: User[];
  lastMessage?: Message;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  chat: Chat;
  sender: User;
  content: string;
  type: MessageType;
  status: MessageStatus;
  chatId: string;
  senderId: string;
  createdAt: string;
  updatedAt: string;
}

export enum MessageType {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  LOCATION = 'LOCATION'
}

export enum MessageStatus {
  SENT = 'SENT',
  DELIVERED = 'DELIVERED',
  READ = 'READ'
}

// Upload Types
export interface UploadResponse {
  url: string;
  key: string;
  bucket: string;
}

// API Client Config
export interface ApiClientConfig extends AxiosRequestConfig {
  baseURL: string;
  timeout?: number;
  headers?: Record<string, string>;
}

// Request Options
export interface RequestOptions {
  signal?: AbortSignal;
  headers?: Record<string, string>;
  params?: Record<string, any>;
}

export interface AddressComponent {
  longName: string;
  shortName: string;
  types: string[];
}

export interface Place {
  placeId: string;
  description: string;
  latitude: number;
  longitude: number;
  formattedAddress?: string;
  location?: {
    lat: number;
    lng: number;
  };
  addressComponents?: {
    longName: string;
    shortName: string;
    types: string[];
  }[];
}

export interface FavoriteVehicle {
  id: number;
  brand: string;
  model: string;
  pricePerDay: number;
  vehiclePlate: string;
  image: string;
  formattedAddress: string;
}

export interface Conversation {
  id: string;
  bookingId: string;
  lastMessage?: Message | null;
  otherUser: {
    id: string;
    fullName: string;
    profilePhotoUrl?: string;
  };
  unreadCount: number;
  onlineUsers?: string[];
  userCount?: number;
  lastMessageAt?: string;
  hostId?: string | number;
  renterId?: string | number;
}

export interface InboxContext {
  unreadCount: number;
}