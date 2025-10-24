# RoutMe API Services

This directory contains the API services for the RoutMe mobile application. The services are built using TypeScript and follow a singleton pattern for better state management and resource utilization.

## Structure

```
src/services/api/
├── client.ts           # Base API client with interceptors and error handling
├── types.ts           # TypeScript interfaces and types
├── auth.service.ts    # Authentication service
├── vehicle.service.ts # Vehicle management service
├── booking.service.ts # Booking management service
├── chat.service.ts    # Real-time chat service
├── review.service.ts  # Review management service
└── upload.service.ts  # File upload service
```

## Features

### Base API Client (`client.ts`)
- Singleton pattern implementation
- Automatic token refresh
- Network connectivity check
- Request/response interceptors
- Error handling
- Environment-aware configuration

### Authentication Service (`auth.service.ts`)
- User registration and login
- Token management
- Password reset
- Email verification
- Profile management
- Session handling

### Vehicle Service (`vehicle.service.ts`)
- Vehicle CRUD operations
- Image upload and management
- Availability management
- Search and filtering
- Location-based queries
- Statistics and analytics

### Booking Service (`booking.service.ts`)
- Booking creation and management
- Payment processing
- Status updates
- History tracking
- Availability checking
- Statistics and reporting

### Chat Service (`chat.service.ts`)
- Real-time messaging
- Message status tracking
- Chat room management
- Participant management
- Message search
- Unread message tracking

### Review Service (`review.service.ts`)
- Review creation and management
- Rating system
- Review moderation
- Statistics and analytics
- Search and filtering
- Like/unlike functionality

### Upload Service (`upload.service.ts`)
- File upload with validation
- Image compression
- Multiple file upload
- Progress tracking
- File type validation
- Size limits enforcement

## Usage

```typescript
import { createApiClient } from './client';
import { AuthService } from './auth.service';
import { VehicleService } from './vehicle.service';
// ... other imports

// Initialize the API client
const apiClient = createApiClient({
  baseURL: 'https://api.routme.com',
  timeout: 10000,
});

// Initialize services
const authService = AuthService.getInstance(apiClient);
const vehicleService = VehicleService.getInstance(apiClient);
// ... other services

// Use the services
async function example() {
  try {
    // Login
    const authResponse = await authService.login({
      email: 'user@example.com',
      password: 'password123',
    });

    // Get vehicles
    const vehicles = await vehicleService.getVehicles({
      type: 'CAR',
      minPrice: 50,
      maxPrice: 200,
    });

    // Create booking
    const booking = await bookingService.createBooking({
      vehicleId: '123',
      startTime: '2024-02-20T10:00:00Z',
      endTime: '2024-02-20T12:00:00Z',
      paymentMethod: 'CARD',
    });
  } catch (error) {
    console.error('Error:', error);
  }
}
```

## Error Handling

All services use a consistent error handling pattern:

```typescript
try {
  const result = await service.method();
  // Handle success
} catch (error) {
  if (error instanceof ApiError) {
    // Handle API-specific errors
    console.error(error.message);
  } else {
    // Handle other errors
    console.error('Unexpected error:', error);
  }
}
```

## Type Safety

All services are fully typed with TypeScript, providing:
- Request/response type safety
- Parameter validation
- Autocomplete support
- Compile-time error checking

## Best Practices

1. **Singleton Pattern**: All services use the singleton pattern to ensure a single instance throughout the app.
2. **Error Handling**: Consistent error handling across all services.
3. **Type Safety**: Full TypeScript support for better development experience.
4. **Resource Management**: Proper cleanup and resource management.
5. **Security**: Token management and secure storage.
6. **Performance**: Optimized network requests and caching.

## Contributing

When adding new features or modifying existing ones:

1. Follow the established patterns and conventions
2. Add proper TypeScript types
3. Include error handling
4. Add appropriate documentation
5. Update tests if necessary

## License

This project is licensed under the MIT License - see the LICENSE file for details. 