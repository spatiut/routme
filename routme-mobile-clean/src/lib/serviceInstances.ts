// src/lib/serviceInstances.ts
import { ApiClient } from '../services/api/client';
import { AuthService } from '../services/api/auth.service';
import { VehicleService } from '../services/api/vehicle.service';
import { BookingService } from '../services/api/booking.service';
import { ChatService } from '../services/api/chat.service';
import { env } from '../config/env';

console.log('API URLs:', {
  main: env.API_URL,
  vehicles: env.VEHICLES_API_URL,
  bookings: env.BOOKINGS_API_URL,
  chat: env.CHAT_API_URL,
});

const apiClient = new ApiClient({ baseURL: env.API_URL });
const vehiclesClient = new ApiClient({ baseURL: env.VEHICLES_API_URL });
const bookingsClient = new ApiClient({ baseURL: env.BOOKINGS_API_URL });
const chatClient = new ApiClient({ baseURL: env.CHAT_API_URL });

const authService = AuthService.getInstance(apiClient);
const vehicleService = VehicleService.getInstance(vehiclesClient);
const bookingService = BookingService.getInstance(bookingsClient);
const chatService = ChatService.getInstance(chatClient);

export {
  apiClient,
  authService,
  vehicleService,
  bookingService,
  chatService,
};