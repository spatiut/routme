type EnvironmentType = 'development' | 'staging' | 'production';

interface Environment {
  ENV: EnvironmentType;
  API_URL: string;
  PLACES_API_URL: string;
  VEHICLES_API_URL: string;
  BOOKINGS_API_URL: string;
  NOTIFICATION_API_URL: string;
  CHAT_API_URL: string;
  CHAT_SOCKET_URL: string;
  VERSION: string;
  BUILD_NUMBER: string;
  SENTRY_DSN?: string;
  GOOGLE_MAPS_API_KEY?: string;
  STRIPE_PUBLISHABLE_KEY?: string;
}

const env: Environment = {
  ENV: (process.env.EXPO_PUBLIC_ENV || 'development') as EnvironmentType,
  API_URL: process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.152:4000/api',
  VEHICLES_API_URL: process.env.EXPO_PUBLIC_VEHICLES_API_URL || 'http://192.168.1.152:4002/api',
  PLACES_API_URL: process.env.EXPO_PUBLIC_PLACES_API_URL || 'http://192.168.1.152:4012/api',
  BOOKINGS_API_URL: process.env.EXPO_PUBLIC_BOOKINGS_API_URL || 'http://192.168.1.152:4004/api',
  NOTIFICATION_API_URL: process.env.EXPO_PUBLIC_NOTIFICATION_API_URL || 'http://192.168.1.152:4013/api',
  CHAT_API_URL: process.env.EXPO_PUBLIC_CHAT_API_URL || 'http://192.168.1.152:4010/api',
  CHAT_SOCKET_URL: process.env.EXPO_PUBLIC_CHAT_SOCKET_URL || 'ws://192.168.1.152:4010/chat',
  VERSION: process.env.EXPO_PUBLIC_VERSION || '1.0.0',
  BUILD_NUMBER: process.env.EXPO_PUBLIC_BUILD_NUMBER || '',
  SENTRY_DSN: process.env.EXPO_PUBLIC_SENTRY_DSN,
  GOOGLE_MAPS_API_KEY: 'AIzaSyCjQCi2GZTMmhO4Uz2tS62quMr9heJgv9Q',
  STRIPE_PUBLISHABLE_KEY: process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY,
};

console.log('Environment:', {
  ENV: env.ENV,
  API_URL: env.API_URL,
  VEHICLES_API_URL: env.VEHICLES_API_URL,
  PLACES_API_URL: env.PLACES_API_URL,
});

console.log('✅ GOOGLE_MAPS_API_KEY:', env.GOOGLE_MAPS_API_KEY);

export { env };