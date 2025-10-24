'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import notificationApi from '@/lib/notificationapi';
import { useAuth } from '@/context/authcontext';

export interface WebNotification {
  id: string;
  title: string;
  body: string;
  type: 'booking_request' | 'booking_accepted' | 'booking_rejected' | 'chat_message' | 'review_received' | 'system_update' | 'payment_received';
  data?: Record<string, any>;
  read: boolean;
  isRead: boolean;
  createdAt: string;
  actionUrl?: string;
  actionText?: string;
}

interface NotificationContextType {
  notifications: WebNotification[];
  unreadCount: number;
  isLoading: boolean;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  removeNotification: (id: string) => Promise<void>;
  clearAllNotifications: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider = ({ children }: { children: React.ReactNode }) => {
  const [notifications, setNotifications] = useState<WebNotification[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();

  const fetchNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      return;
    }

    try {
      setIsLoading(true);
      
      const response = await notificationApi.get('/notifications');
      console.log('📢 Notifications fetched:', response.data);
      
      // Handle different response structures
      let notificationData: WebNotification[] = [];
      if (response.data && Array.isArray(response.data.notifications)) {
        notificationData = response.data.notifications;
      } else if (Array.isArray(response.data)) {
        notificationData = response.data;
      } else if (response.data && response.data.data && Array.isArray(response.data.data)) {
        notificationData = response.data.data;
      }
      
      // Normalize the data to ensure both 'read' and 'isRead' properties
      const normalizedData = notificationData.map(notification => ({
        ...notification,
        read: notification.read ?? notification.isRead ?? false,
        isRead: notification.isRead ?? notification.read ?? false,
      }));
      
      setNotifications(normalizedData);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
      setNotifications([]);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchNotifications();
    
    // Set up polling for new notifications every 30 seconds
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const markAsRead = useCallback(async (id: string) => {
    try {
      await notificationApi.patch(`/notifications/${id}/read`);
      setNotifications(prev => 
        prev.map(notification => 
          notification.id === id 
            ? { ...notification, read: true, isRead: true } 
            : notification
        )
      );
      console.log('📢 Notification marked as read:', id);
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
      throw error;
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    if (!user?.id) return;
    
    try {
      await notificationApi.patch(`/notifications/user/${user.id}/read-all`);
      setNotifications(prev => 
        prev.map(notification => ({ ...notification, read: true, isRead: true }))
      );
      console.log('📢 All notifications marked as read');
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
      throw error;
    }
  }, [user?.id]);

  const removeNotification = useCallback(async (id: string) => {
    try {
      await notificationApi.delete(`/notifications/${id}`);
      setNotifications(prev => prev.filter(notification => notification.id !== id));
      console.log('📢 Notification removed:', id);
    } catch (error) {
      console.error('Failed to remove notification:', error);
      throw error;
    }
  }, []);

  const clearAllNotifications = useCallback(async () => {
    try {
      // Note: Backend might not have a clear-all endpoint, 
      // so we'll delete them one by one or implement it differently
      const deletePromises = notifications.map(notification => 
        notificationApi.delete(`/notifications/${notification.id}`)
      );
      await Promise.all(deletePromises);
      setNotifications([]);
      console.log('📢 All notifications cleared');
    } catch (error) {
      console.error('Failed to clear all notifications:', error);
      throw error;
    }
  }, [notifications]);

  const refreshNotifications = useCallback(async () => {
    await fetchNotifications();
  }, [fetchNotifications]);

  const unreadCount = notifications.filter(notification => !notification.read && !notification.isRead).length;

  const value: NotificationContextType = {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllAsRead,
    removeNotification,
    clearAllNotifications,
    refreshNotifications,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}; 