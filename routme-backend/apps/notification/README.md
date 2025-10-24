# Notification Microservice

A comprehensive notification system for the RoutMe ride-sharing platform that handles push notifications, email notifications, SMS notifications, and in-app notifications.

## Features

- **Multi-channel notifications**: Push, email, SMS, and in-app notifications
- **Real-time delivery**: Immediate and scheduled notifications
- **Rich notification types**: Booking, payment, chat, system, and promotional notifications
- **Priority levels**: Low, medium, high, and urgent priorities
- **Delivery tracking**: Status tracking with retry mechanisms
- **User preferences**: Granular control over notification types and channels
- **Scheduled notifications**: Future-dated notification delivery
- **Expiration handling**: Automatic cleanup of expired notifications
- **Firebase integration**: FCM for push notifications on iOS and Android

## Architecture

### Backend Components

- **Notification Entity**: Comprehensive data model with all notification fields
- **Notification Service**: Core business logic for notification management
- **Push Notification Service**: Firebase Cloud Messaging integration
- **Notification Controller**: REST API and microservice message handlers
- **Scheduled Jobs**: Automated notification processing and cleanup

### Mobile Components

- **Notification Service**: Expo notifications integration
- **Notification Context**: React context for state management
- **Notification API**: Backend communication layer
- **UI Components**: NotificationBadge, NotificationItem, and screens

## API Endpoints

### REST Endpoints

```
POST   /api/notifications                    # Create notification
GET    /api/notifications                    # Get all notifications
GET    /api/notifications/:id                # Get specific notification
PATCH  /api/notifications/:id                # Update notification
DELETE /api/notifications/:id                # Delete notification
PATCH  /api/notifications/:id/read           # Mark as read
GET    /api/notifications/user/:userId       # Get user notifications
PATCH  /api/notifications/user/:userId/read-all  # Mark all as read
GET    /api/notifications/user/:userId/unread-count  # Get unread count
```

### Microservice Message Patterns

```
create-notification                    # Create notification
get-user-notifications                 # Get user notifications
get-unread-count                       # Get unread count
mark-notification-read                 # Mark as read
mark-all-notifications-read            # Mark all as read
send-notification                      # Send notification
booking-request-notification           # Booking request notification
booking-accepted-notification          # Booking accepted notification
driver-arrived-notification            # Driver arrived notification
ride-completed-notification            # Ride completed notification
payment-received-notification          # Payment received notification
chat-message-notification              # Chat message notification
review-received-notification           # Review received notification
vehicle-approved-notification          # Vehicle approved notification
document-expiring-notification         # Document expiring notification
```

## Notification Types

### Booking Notifications
- `booking_request`: New booking request from driver
- `booking_accepted`: Booking accepted by driver
- `booking_rejected`: Booking rejected by driver
- `booking_cancelled`: Booking cancelled
- `booking_completed`: Booking completed
- `driver_arrived`: Driver arrived at pickup location

### Payment Notifications
- `payment_received`: Payment received
- `payment_failed`: Payment failed

### Ride Notifications
- `ride_started`: Ride started
- `ride_completed`: Ride completed
- `driver_location_update`: Driver location update

### Communication Notifications
- `chat_message`: New chat message
- `review_received`: New review received

### System Notifications
- `system_update`: System update
- `vehicle_approved`: Vehicle approved
- `vehicle_rejected`: Vehicle rejected
- `document_expiring`: Document expiring soon
- `safety_alert`: Safety alert

### Promotional Notifications
- `promotional`: Promotional content

## Priority Levels

- **LOW**: Non-urgent notifications
- **MEDIUM**: Standard notifications (default)
- **HIGH**: Important notifications
- **URGENT**: Critical notifications

## Status Tracking

- **PENDING**: Notification created, waiting to be sent
- **SENT**: Notification sent to delivery service
- **DELIVERED**: Notification successfully delivered
- **READ**: Notification read by user
- **FAILED**: Delivery failed

## Configuration

### Environment Variables

```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=password
DB_NAME=routme_notifications

# Service Ports
NOTIFICATION_HOST=127.0.0.1
NOTIFICATION_TCP_PORT=4013
PORT=4012

# Firebase (for push notifications)
FIREBASE_SERVICE_ACCOUNT={"type": "service_account", ...}
FIREBASE_PROJECT_ID=your-project-id

# JWT
JWT_SECRET=your-jwt-secret

# Other Services
MAIL_HOST=127.0.0.1
MAIL_TCP_PORT=4004
AUTH_HOST=127.0.0.1
AUTH_TCP_PORT=4000
BOOKING_HOST=127.0.0.1
BOOKING_TCP_PORT=4001
VEHICLE_HOST=127.0.0.1
VEHICLE_TCP_PORT=4002
REVIEW_HOST=127.0.0.1
REVIEW_TCP_PORT=4005
CHAT_HOST=127.0.0.1
CHAT_TCP_PORT=4006
```

### Firebase Setup

1. Create a Firebase project
2. Download the service account JSON file
3. Set the `FIREBASE_SERVICE_ACCOUNT` environment variable with the JSON content
4. Set the `FIREBASE_PROJECT_ID` environment variable

## Mobile Integration

### Setup

1. Install dependencies:
```bash
npm install expo-notifications firebase-admin
```

2. Configure Expo notifications in `app.config.js`:
```javascript
export default {
  expo: {
    // ... other config
    plugins: [
      [
        'expo-notifications',
        {
          icon: './assets/notification-icon.png',
          color: '#ffffff',
        },
      ],
    ],
  },
};
```

3. Initialize notification service in your app:
```typescript
import { notificationService } from '@services/NotificationService';

// In your app initialization
await notificationService.initialize();
```

### Usage

```typescript
import { useNotifications } from '@contexts/NotificationContext';

function MyComponent() {
  const { notifications, unreadCount, markAsRead } = useNotifications();
  
  // Use notification data
}
```

## Scheduled Jobs

The service includes several automated jobs:

- **sendScheduledNotifications**: Runs every minute to send pending scheduled notifications
- **cleanupExpiredNotifications**: Runs daily at midnight to remove expired notifications
- **retryFailedNotifications**: Runs every 5 minutes to retry failed notifications (max 3 attempts)

## Error Handling

- Comprehensive error logging with structured data
- Automatic retry mechanisms for failed deliveries
- Graceful degradation when services are unavailable
- User-friendly error messages

## Performance Considerations

- Database indexing on frequently queried fields
- Pagination for notification lists
- Efficient query building with TypeORM
- Connection pooling for database operations
- Rate limiting to prevent abuse

## Security

- JWT authentication for API endpoints
- Input validation with class-validator
- SQL injection prevention with TypeORM
- Sensitive data sanitization in logs
- CORS configuration

## Testing

```bash
# Run tests
npm test

# Run e2e tests
npm run test:e2e

# Run with coverage
npm run test:cov
```

## Deployment

### Docker

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY dist ./dist

EXPOSE 4012

CMD ["node", "dist/main"]
```

### Environment Setup

1. Set up PostgreSQL database
2. Configure environment variables
3. Set up Firebase project
4. Deploy the service
5. Configure load balancer and health checks

## Monitoring

- Application logs with structured data
- Database query performance monitoring
- Notification delivery success rates
- Error tracking and alerting
- User engagement metrics

## Future Enhancements

- WebSocket support for real-time notifications
- Advanced notification templates
- A/B testing for notification content
- Analytics dashboard
- Bulk notification operations
- Notification scheduling UI
- Multi-language support
- Rich media notifications 