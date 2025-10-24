import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as admin from 'firebase-admin';

@Injectable()
export class PushNotificationService {
  private readonly logger = new Logger(PushNotificationService.name);
  private firebaseApp!: admin.app.App;

  constructor(private readonly configService: ConfigService) {
    this.initializeFirebase();
  }

  private initializeFirebase(): void {
    try {
      const serviceAccount = this.configService.get<string>('FIREBASE_SERVICE_ACCOUNT');
      const projectId = this.configService.get<string>('FIREBASE_PROJECT_ID');

      if (!serviceAccount || !projectId) {
        this.logger.warn('Firebase configuration not found, push notifications will be disabled');
        return;
      }

      const serviceAccountJson = JSON.parse(serviceAccount);

      this.firebaseApp = admin.initializeApp({
        credential: admin.credential.cert(serviceAccountJson),
        projectId,
      });

      this.logger.log('Firebase Admin SDK initialized successfully');
    } catch (error) {
      this.logger.error(`Failed to initialize Firebase: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async sendPushNotification(notification: any): Promise<void> {
    try {
      if (!this.firebaseApp) {
        this.logger.warn('Firebase not initialized, skipping push notification');
        return;
      }

      const message: admin.messaging.Message = {
        token: notification.deviceToken,
        notification: {
          title: notification.title,
          body: notification.body,
        },
        data: notification.data || {},
        android: {
          priority: this.mapPriorityToAndroidMessage(notification.priority),
          notification: {
            channelId: this.getChannelId(notification.type),
            sound: 'default',
          },
        },
        apns: {
          payload: {
            aps: {
              alert: {
                title: notification.title,
                body: notification.body,
              },
              sound: 'default',
              badge: 1,
            },
          },
        },
      };

      const response = await this.firebaseApp.messaging().send(message);
      this.logger.log(`Push notification sent successfully: ${response}`);
    } catch (error) {
      this.logger.error(`Error sending push notification: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  async sendMulticastNotification(
    deviceTokens: string[],
    title: string,
    body: string,
    data?: Record<string, string>,
  ): Promise<admin.messaging.BatchResponse> {
    if (!this.firebaseApp || deviceTokens.length === 0) {
      return { successCount: 0, failureCount: 0, responses: [] };
    }

    try {
      const message: admin.messaging.MulticastMessage = {
        tokens: deviceTokens,
        notification: {
          title,
          body,
        },
        data,
        android: {
          priority: 'high',
          notification: {
            channelId: 'general',
            priority: 'high',
            defaultSound: true,
            defaultVibrateTimings: true,
          },
        },
        apns: {
          payload: {
            aps: {
              alert: {
                title,
                body,
              },
              sound: 'default',
              badge: 1,
            },
          },
        },
      };

      const response = await this.firebaseApp.messaging().sendMulticast(message);
      this.logger.log(`Multicast notification sent: ${response.successCount} successful, ${response.failureCount} failed`);
      return response;
    } catch (error) {
      this.logger.error(`Error sending multicast notification: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  async sendTopicNotification(
    topic: string,
    title: string,
    body: string,
    data?: Record<string, string>,
  ): Promise<string> {
    if (!this.firebaseApp) {
      throw new Error('Firebase not initialized');
    }

    try {
      const message: admin.messaging.Message = {
        topic,
        notification: {
          title,
          body,
        },
        data,
        android: {
          priority: 'high',
          notification: {
            channelId: 'general',
            priority: 'high',
            defaultSound: true,
            defaultVibrateTimings: true,
          },
        },
        apns: {
          payload: {
            aps: {
              alert: {
                title,
                body,
              },
              sound: 'default',
              badge: 1,
            },
          },
        },
      };

      const response = await this.firebaseApp.messaging().send(message);
      this.logger.log(`Topic notification sent to ${topic}: ${response}`);
      return response;
    } catch (error) {
      this.logger.error(`Error sending topic notification: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  async subscribeToTopic(deviceTokens: string[], topic: string): Promise<admin.messaging.MessagingTopicManagementResponse> {
    if (!this.firebaseApp || deviceTokens.length === 0) {
      return { successCount: 0, failureCount: 0, errors: [] };
    }

    try {
      const response = await this.firebaseApp.messaging().subscribeToTopic(deviceTokens, topic);
      this.logger.log(`Subscribed ${response.successCount} devices to topic ${topic}`);
      return response;
    } catch (error) {
      this.logger.error(`Error subscribing to topic: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  async unsubscribeFromTopic(deviceTokens: string[], topic: string): Promise<admin.messaging.MessagingTopicManagementResponse> {
    if (!this.firebaseApp || deviceTokens.length === 0) {
      return { successCount: 0, failureCount: 0, errors: [] };
    }

    try {
      const response = await this.firebaseApp.messaging().unsubscribeFromTopic(deviceTokens, topic);
      this.logger.log(`Unsubscribed ${response.successCount} devices from topic ${topic}`);
      return response;
    } catch (error) {
      this.logger.error(`Error unsubscribing from topic: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  private mapPriorityToAndroidMessage(priority: string): 'high' | 'normal' {
    switch (priority) {
      case 'urgent':
      case 'high':
        return 'high';
      case 'low':
      case 'min':
      case 'max':
      default:
        return 'normal';
    }
  }

  private getChannelId(type: string): string {
    switch (type) {
      case 'booking_request':
      case 'booking_accepted':
      case 'booking_completed':
      case 'driver_arrived':
        return 'booking';
      case 'chat_message':
        return 'message';
      case 'payment_received':
      case 'payment_failed':
        return 'payment';
      case 'system_update':
      case 'vehicle_approved':
      case 'vehicle_rejected':
        return 'system';
      case 'reminder':
      case 'document_expiring':
        return 'reminder';
      default:
        return 'default';
    }
  }
} 