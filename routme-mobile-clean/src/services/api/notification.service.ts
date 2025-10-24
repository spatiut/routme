import { ApiClient } from './client';
import { logger } from '../logger';
import { Platform } from 'react-native';
import { env } from '../../config/env';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface NotificationPreferences {
  bookingNotifications: boolean;
  messageNotifications: boolean;
  systemNotifications: boolean;
  reminderNotifications: boolean;
  emailNotifications: boolean;
  pushNotifications: boolean;
}

export interface ServerNotification {
  id: string;
  title: string;
  body: string;
  type: 'booking_request' | 'booking_accepted' | 'booking_rejected' | 'booking_cancelled' | 'booking_completed' | 'payment_received' | 'payment_failed' | 'ride_started' | 'ride_completed' | 'driver_arrived' | 'driver_location_update' | 'chat_message' | 'review_received' | 'promotional' | 'system_update' | 'vehicle_approved' | 'vehicle_rejected' | 'document_expiring' | 'safety_alert' | 'identity_approved' | 'identity_rejected' | 'driver_license_approved' | 'driver_license_rejected';
  data?: any;
  timestamp: string;
  read: boolean;
  userId: number;
}

interface ApiResponse<T> {
  data: T;
  message?: string;
  success?: boolean;
}

export class NotificationService {
  private static instance: NotificationService;
  private readonly client: ApiClient;
  private expoPushToken: string | null = null;
  private notificationListener: Notifications.Subscription | null = null;
  private responseListener: Notifications.Subscription | null = null;

  private constructor() {
    this.client = new ApiClient({
      baseURL: env.NOTIFICATION_API_URL || 'http://192.168.1.151:4013/api',
      timeout: 10000,
    });
  }

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  // Initialize notifications
  async initialize(): Promise<void> {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        logger.warn('Notification permissions not granted');
        return;
      }

      if (Device.isDevice) {
        try {
          // Try to get project ID from various sources
          const projectId = Constants.expoConfig?.extra?.eas?.projectId || 
                           Constants.expoConfig?.extra?.projectId ||
                           process.env.EXPO_PUBLIC_PROJECT_ID;
          
          if (projectId) {
            const token = await Notifications.getExpoPushTokenAsync({
              projectId: projectId,
            });
            this.expoPushToken = token.data;
            logger.info('Expo push token obtained', { token: token.data });
            
            // Register token with backend
            await this.registerPushToken(token.data);
          } else {
            logger.warn('No project ID found for push notifications. Notifications will work in-app only.');
          }
        } catch (error) {
          logger.error('Failed to get push token', error instanceof Error ? error : new Error(String(error)));
        }
      }

      // Set up Android notification channels
      if (Platform.OS === 'android') {
        await this.setupAndroidChannels();
      }

      // Set notification handler
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
          shouldShowBanner: true,
          shouldShowList: true,
        }),
      });

      // Set up notification listeners
      this.setupNotificationListeners();

      logger.info('Notification service initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize notifications', error instanceof Error ? error : new Error(String(error)));
    }
  }

  private async setupAndroidChannels(): Promise<void> {
    await Notifications.setNotificationChannelAsync('booking', {
      name: 'Booking Notifications',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });

    await Notifications.setNotificationChannelAsync('message', {
      name: 'Message Notifications',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });

    await Notifications.setNotificationChannelAsync('system', {
      name: 'System Notifications',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });

    await Notifications.setNotificationChannelAsync('reminder', {
      name: 'Reminder Notifications',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  private setupNotificationListeners(): void {
    // Listen for incoming notifications
    this.notificationListener = Notifications.addNotificationReceivedListener(notification => {
      logger.info('Notification received', { notification });
      this.handleNotificationReceived(notification);
    });

    // Listen for notification responses (when user taps notification)
    this.responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      logger.info('Notification response', { response });
      this.handleNotificationResponse(response);
    });
  }

  private async handleNotificationReceived(notification: Notifications.Notification): Promise<void> {
    try {
      // Update local notification count
      const currentCount = await this.getUnreadCount();
      await AsyncStorage.setItem('notificationCount', (currentCount + 1).toString());

      // Emit event for UI updates
      // You can use a state management solution like Redux or Context here
    } catch (error) {
      logger.error('Error handling notification received', error instanceof Error ? error : new Error(String(error)));
    }
  }

  private async handleNotificationResponse(response: Notifications.NotificationResponse): Promise<void> {
    try {
      const { notification } = response;
      const data = notification.request.content.data;

      // Mark notification as read
      if (data?.notificationId && typeof data.notificationId === 'string') {
        await this.markAsRead(data.notificationId);
      }

      // Handle navigation based on notification type
      await this.handleNotificationNavigation(data);
    } catch (error) {
      logger.error('Error handling notification response', error instanceof Error ? error : new Error(String(error)));
    }
  }

  private async handleNotificationNavigation(data: any): Promise<void> {
    // This should be implemented based on your navigation structure
    // You can use expo-router or react-navigation here
    logger.info('Navigate to', { data });
  }

  // API Methods
  async getNotifications(): Promise<ServerNotification[]> {
    try {
      const response = await this.client.get<ApiResponse<{ notifications: ServerNotification[]; total: number }>>('/notifications');
      logger.info('Fetched notifications from server');
      
      // Debug the response structure
      logger.info('Response structure:', JSON.stringify(response, null, 2));
      
      // Handle different possible response structures
      if (response && typeof response === 'object') {
        if ('data' in response && response.data && 'notifications' in response.data) {
          return (response.data as any).notifications;
        } else if ('notifications' in response) {
          return (response as any).notifications;
        } else if ('data' in response && Array.isArray(response.data)) {
          return response.data as ServerNotification[];
        }
      }
      
      logger.warn('Unexpected response structure, returning empty array');
      return [];
    } catch (error) {
      logger.error('Failed to fetch notifications', error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }

  async markAsRead(notificationId: string): Promise<void> {
    try {
      await this.client.patch(`/notifications/${notificationId}/read`);
      logger.info('Marked notification as read', { notificationId });
      
      // Update local count
      const currentCount = await this.getUnreadCount();
      if (currentCount > 0) {
        await AsyncStorage.setItem('notificationCount', (currentCount - 1).toString());
      }
    } catch (error) {
      logger.error('Failed to mark notification as read', error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }

  async markAllAsRead(): Promise<void> {
    try {
      await this.client.patch('/notifications/read-all');
      logger.info('Marked all notifications as read');
      
      // Reset local count
      await AsyncStorage.setItem('notificationCount', '0');
    } catch (error) {
      logger.error('Failed to mark all notifications as read', error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }

  async deleteNotification(notificationId: string): Promise<void> {
    try {
      await this.client.delete(`/notifications/${notificationId}`);
      logger.info('Deleted notification', { notificationId });
    } catch (error) {
      logger.error('Failed to delete notification', error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }

  async clearAllNotifications(): Promise<void> {
    try {
      await this.client.delete('/notifications');
      logger.info('Cleared all notifications');
      await AsyncStorage.setItem('notificationCount', '0');
    } catch (error) {
      logger.error('Failed to clear all notifications', error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }

  async getNotificationPreferences(): Promise<NotificationPreferences> {
    try {
      const response = await this.client.get<ApiResponse<NotificationPreferences>>('/notifications/preferences');
      logger.info('Fetched notification preferences');
      
      // Handle different possible response structures
      if (response && typeof response === 'object') {
        if ('data' in response && response.data) {
          return response.data as NotificationPreferences;
        } else if (response && typeof response === 'object' && !('data' in response)) {
          return response as NotificationPreferences;
        }
      }
      
      logger.warn('Unexpected response structure for preferences, returning defaults');
      return {
        bookingNotifications: true,
        messageNotifications: true,
        systemNotifications: true,
        reminderNotifications: true,
        emailNotifications: true,
        pushNotifications: true,
      };
    } catch (error) {
      logger.error('Failed to fetch notification preferences', error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }

  async updateNotificationPreferences(preferences: Partial<NotificationPreferences>): Promise<NotificationPreferences> {
    try {
      const response = await this.client.patch<ApiResponse<NotificationPreferences>>('/notifications/preferences', preferences);
      logger.info('Updated notification preferences');
      
      // Handle different possible response structures
      if (response && typeof response === 'object') {
        if ('data' in response && response.data) {
          return response.data as NotificationPreferences;
        } else if (response && typeof response === 'object' && !('data' in response)) {
          return response as NotificationPreferences;
        }
      }
      
      logger.warn('Unexpected response structure for updated preferences, returning input preferences');
      return preferences as NotificationPreferences;
    } catch (error) {
      logger.error('Failed to update notification preferences', error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }

  async registerPushToken(token: string): Promise<void> {
    try {
      await this.client.post('/notifications/register-device', { 
        deviceToken: token,
        platform: Platform.OS 
      });
      logger.info('Registered push token');
    } catch (error) {
      logger.error('Failed to register push token', error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }

  async unregisterPushToken(): Promise<void> {
    try {
      await this.client.delete('/notifications/push-token');
      logger.info('Unregistered push token');
    } catch (error) {
      logger.error('Failed to unregister push token', error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }

  async getUnreadCount(): Promise<number> {
    try {
      const response = await this.client.get<ApiResponse<{ unreadCount: number }>>('/notifications/unread-count');
      logger.info('Fetched unread notification count');
      
      // Handle different possible response structures
      if (response && typeof response === 'object') {
        if ('data' in response && response.data && 'unreadCount' in response.data) {
          const count = (response.data as any).unreadCount;
          await AsyncStorage.setItem('notificationCount', count.toString());
          return count;
        } else if ('unreadCount' in response) {
          const count = (response as any).unreadCount;
          await AsyncStorage.setItem('notificationCount', count.toString());
          return count;
        }
      }
      
      logger.warn('Unexpected response structure for unread count, returning cached value');
      const cachedCount = await AsyncStorage.getItem('notificationCount');
      return cachedCount ? parseInt(cachedCount, 10) : 0;
    } catch (error) {
      logger.error('Failed to fetch unread count', error instanceof Error ? error : new Error(String(error)));
      // Return cached count if available
      const cachedCount = await AsyncStorage.getItem('notificationCount');
      return cachedCount ? parseInt(cachedCount, 10) : 0;
    }
  }

  // Local notification methods
  async scheduleLocalNotification(title: string, body: string, data?: any, trigger?: any): Promise<string> {
    try {
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data,
          sound: 'default',
        },
        trigger: trigger || null, // Send immediately if no trigger
      });
      logger.info('Local notification scheduled', { notificationId, title });
      return notificationId;
    } catch (error) {
      logger.error('Failed to schedule local notification', error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }

  async cancelNotification(notificationId: string): Promise<void> {
    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
      logger.info('Local notification cancelled', { notificationId });
    } catch (error) {
      logger.error('Failed to cancel local notification', error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }

  async cancelAllNotifications(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      logger.info('All local notifications cancelled');
    } catch (error) {
      logger.error('Failed to cancel all local notifications', error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }

  // Badge count management
  async getBadgeCount(): Promise<number> {
    try {
      return await Notifications.getBadgeCountAsync();
    } catch (error) {
      logger.error('Error getting badge count', error instanceof Error ? error : new Error(String(error)));
      return 0;
    }
  }

  async setBadgeCount(count: number): Promise<void> {
    try {
      await Notifications.setBadgeCountAsync(count);
    } catch (error) {
      logger.error('Error setting badge count', error instanceof Error ? error : new Error(String(error)));
    }
  }

  async clearBadge(): Promise<void> {
    try {
      await Notifications.setBadgeCountAsync(0);
    } catch (error) {
      logger.error('Error clearing badge', error instanceof Error ? error : new Error(String(error)));
    }
  }

  // Getter for push token
  getPushToken(): string | null {
    return this.expoPushToken;
  }

  // Cleanup method
  cleanup(): void {
    if (this.notificationListener) {
      Notifications.removeNotificationSubscription(this.notificationListener);
    }
    if (this.responseListener) {
      Notifications.removeNotificationSubscription(this.responseListener);
    }
  }
}

// Export singleton instance
export const notificationService = NotificationService.getInstance(); 