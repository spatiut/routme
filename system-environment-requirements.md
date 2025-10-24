# 🌍 System Environment Variables - Complete Reference

## Overview
This document contains ALL required environment variables for the RoutMe backend system including the new chat encryption and conversation protection features.

## Core Database Configuration

```env
# PostgreSQL Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_secure_password
DB_NAME=routme_db
```

## Service Network Configuration

```env
# Auth Service
AUTH_HOST=127.0.0.1
AUTH_TCP_PORT=4000
PORT=4001  # HTTP port for auth service

# Booking Service  
BOOKING_HOST=127.0.0.1
BOOKING_TCP_PORT=4001

# Vehicle Service
VEHICLE_HOST=127.0.0.1
VEHICLE_TCP_PORT=4002

# Chat Service (NEW)
CHAT_HOST=127.0.0.1
CHAT_TCP_PORT=4011
CHAT_HTTP_PORT=4010

# Notification Service
NOTIFICATION_HOST=127.0.0.1
NOTIFICATION_TCP_PORT=4013
NOTIFICATION_HTTP_PORT=4012

# Mail Service
MAIL_HOST=127.0.0.1
MAIL_TCP_PORT=4004

# Review Service
REVIEW_HOST=127.0.0.1
REVIEW_TCP_PORT=4005

# Admin Service
ADMIN_HOST=127.0.0.1
ADMIN_TCP_PORT=4007
```

## Security Configuration

```env
# JWT Configuration
JWT_SECRET=your_super_secure_jwt_secret_key_minimum_256_bits

# Chat Encryption (NEW - CRITICAL)
CHAT_ENCRYPTION_SECRET=your_super_secure_encryption_secret_for_chat_data

# Session Configuration
SESSION_SECRET=your_session_secret_key
```

## External Services

```env
# Cloudinary (File Storage)
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Firebase (Push Notifications)
FIREBASE_SERVICE_ACCOUNT={"type": "service_account", "project_id": "your-project-id", ...}
FIREBASE_PROJECT_ID=your-firebase-project-id

# Email Configuration (Optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

## Frontend Configuration

```env
# CORS Configuration
FRONTEND_URL=http://localhost:3000

# Additional CORS Origins (for mobile)
MOBILE_DEV_URL=http://192.168.1.151:8081
```

## Development vs Production

### Development (.env.development)
```env
NODE_ENV=development
LOG_LEVEL=debug
DB_LOGGING=true
RATE_LIMIT_TTL=60000
RATE_LIMIT_MAX=100
```

### Production (.env.production)
```env
NODE_ENV=production
LOG_LEVEL=warn
DB_LOGGING=false
RATE_LIMIT_TTL=60000
RATE_LIMIT_MAX=20
HTTPS_ONLY=true
```

## 🔐 Critical Security Notes

### Chat Encryption Secret
**EXTREMELY IMPORTANT**: The `CHAT_ENCRYPTION_SECRET` is used to derive encryption keys for archived conversations. 

⚠️ **WARNING**: 
- This secret MUST be consistent across all instances
- Changing this secret will make existing encrypted conversations unreadable
- Use a strong, random 256-bit key
- Never commit this to version control

**Generate a secure key:**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### JWT Secret
Use a strong, random secret for JWT signing:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

## 📦 Service Dependencies

Each service requires these common variables:
- `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME`
- `JWT_SECRET`
- Network configuration for services it communicates with

### Chat Service Specific
```env
CHAT_ENCRYPTION_SECRET=required_for_message_encryption
AUTH_HOST=required_for_user_validation
BOOKING_HOST=required_for_booking_status_checks
NOTIFICATION_HOST=required_for_chat_notifications
```

### Booking Service Specific  
```env
CHAT_HOST=required_for_conversation_protection
NOTIFICATION_HOST=required_for_booking_notifications
MAIL_HOST=required_for_email_notifications
```

### Admin Service Specific
```env
CHAT_HOST=required_for_chat_management_operations
```

## 🔧 TypeORM Configuration Notes

For initial setup with new encryption schema:
```env
# Temporary for first run only - REMOVE after database is created
TYPEORM_DROP_SCHEMA=true
```

## 📊 Monitoring & Logging

```env
# Log Levels: error, warn, log, debug, verbose
LOG_LEVEL=log

# Enable detailed SQL logging (development only)
DB_LOGGING=false

# Rate limiting
RATE_LIMIT_TTL=60000  # Time window in ms
RATE_LIMIT_MAX=20     # Max requests per window
```

## ✅ Validation Checklist

Before starting the system, ensure:

- [ ] All database credentials are correct
- [ ] All service ports are available and unique
- [ ] `JWT_SECRET` is set and secure (minimum 32 characters)
- [ ] `CHAT_ENCRYPTION_SECRET` is set and secure (64+ characters)
- [ ] Cloudinary credentials are valid (if using file uploads)
- [ ] Firebase configuration is complete (if using push notifications)
- [ ] Network connectivity between services is available
- [ ] Database exists and is accessible

## 🚀 Quick Start Template

```env
# Copy this template and fill in your values

# Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=CHANGE_ME
DB_NAME=routme_db

# Security (GENERATE NEW KEYS)
JWT_SECRET=GENERATE_NEW_SECRET_64_CHARS_MINIMUM
CHAT_ENCRYPTION_SECRET=GENERATE_NEW_SECRET_64_CHARS_MINIMUM

# Service Network (Default Local Development)
AUTH_HOST=127.0.0.1
AUTH_TCP_PORT=4000
BOOKING_HOST=127.0.0.1
BOOKING_TCP_PORT=4001
VEHICLE_HOST=127.0.0.1
VEHICLE_TCP_PORT=4002
CHAT_HOST=127.0.0.1
CHAT_TCP_PORT=4011
NOTIFICATION_HOST=127.0.0.1
NOTIFICATION_TCP_PORT=4013
MAIL_HOST=127.0.0.1
MAIL_TCP_PORT=4004
REVIEW_HOST=127.0.0.1
REVIEW_TCP_PORT=4005
ADMIN_HOST=127.0.0.1
ADMIN_TCP_PORT=4007

# External Services (Optional - configure as needed)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_SERVICE_ACCOUNT={}

# Development
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

## 🔥 Common Issues & Solutions

### "CHAT_ENCRYPTION_SECRET not found"
**Solution**: Set the environment variable in your `.env` file:
```env
CHAT_ENCRYPTION_SECRET=your_64_character_secure_secret_key
```

### "Cannot connect to service X"
**Solution**: Verify the HOST and TCP_PORT variables for that service are correct and the service is running.

### "Database connection failed" 
**Solution**: Check DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, and ensure PostgreSQL is running.

### "JWT verification failed"
**Solution**: Ensure JWT_SECRET is identical across all services and is properly set.

This configuration supports the complete RoutMe system with chat encryption, conversation protection, booking automation, and admin management features. 