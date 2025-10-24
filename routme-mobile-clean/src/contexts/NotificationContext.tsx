import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { notificationService, ServerNotification } from '@services/api/notification.service';
import { logger } from '@services/logger';

interface NotificationContextType {
  notifications: ServerNotification[];
  unreadCount: number;
  addNotification: (notification: Omit<ServerNotification, 'id' | 'timestamp' | 'read'>) => void;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  removeNotification: (id: string) => Promise<void>;
  clearAllNotifications: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  isLoading: boolean;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

const NOTIFICATIONS_STORAGE_KEY = '@routme/notifications';

export const NotificationProvider = ({ children }: { children: React.ReactNode }) => {
  const [notifications, setNotifications] = useState<ServerNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize notification service on mount
  useEffect(() => {
    const initializeNotifications = async () => {
      try {
        await notificationService.initialize();
        logger.info('Notification service initialized successfully');
      } catch (error) {
        logger.error('Failed to initialize notification service', error instanceof Error ? error : new Error(String(error)));
      }
    };

    initializeNotifications();
  }, []);

  // Load notifications from storage on mount
  useEffect(() => {
    loadNotifications();
  }, []);

  const saveNotifications = useCallback(async (newNotifications: ServerNotification[]) => {
    try {
      await AsyncStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(newNotifications));
    } catch (error) {
      logger.error('Error saving notifications', error instanceof Error ? error : new Error(String(error)));
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    try {
      setIsLoading(true);
      // Try to load from server first
      try {
        const serverNotifications = await notificationService.getNotifications();
        setNotifications(serverNotifications);
        await saveNotifications(serverNotifications);
        logger.info('Notifications loaded from server', { count: serverNotifications.length });
        return;
      } catch (serverError) {
        logger.warn('Failed to load from server, using cached data', { error: serverError });
      }

      // Fallback to cached data
      const stored = await AsyncStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setNotifications(parsed);
        logger.info('Notifications loaded from cache', { count: parsed.length });
      }
    } catch (error) {
      logger.error('Error loading notifications', error instanceof Error ? error : new Error(String(error)));
    } finally {
      setIsLoading(false);
    }
  }, [saveNotifications]);

  const addNotification = useCallback((notification: Omit<ServerNotification, 'id' | 'timestamp' | 'read'>) => {
    const newNotification: ServerNotification = {
      ...notification,
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      read: false,
    };

    setNotifications(prev => {
      const updated = [newNotification, ...prev];
      saveNotifications(updated);
      return updated;
    });

    logger.info('Notification added:', newNotification);
  }, [saveNotifications]);

  const markAsRead = useCallback(async (id: string) => {
    try {
      // Update server first
      await notificationService.markAsRead(id);
      
      // Update local state
      setNotifications(prev => {
        const updated = prev.map(notification =>
          notification.id === id ? { ...notification, read: true, isRead: true } : notification
        );
        saveNotifications(updated);
        return updated;
      });
    } catch (error) {
      logger.error('Error marking notification as read', error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }, [saveNotifications]);

  const markAllAsRead = useCallback(async () => {
    try {
      // Update server first
      await notificationService.markAllAsRead();
      
      // Update local state
      setNotifications(prev => {
        const updated = prev.map(notification => ({ ...notification, read: true, isRead: true }));
        saveNotifications(updated);
        return updated;
      });
    } catch (error) {
      logger.error('Error marking all notifications as read', error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }, [saveNotifications]);

  const removeNotification = useCallback(async (id: string) => {
    try {
      // Update server first
      await notificationService.deleteNotification(id);
      
      // Update local state
      setNotifications(prev => {
        const updated = prev.filter(notification => notification.id !== id);
        saveNotifications(updated);
        return updated;
      });
    } catch (error) {
      logger.error('Error removing notification', error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }, [saveNotifications]);

  const clearAllNotifications = useCallback(async () => {
    try {
      // Update server first
      await notificationService.clearAllNotifications();
      
      // Update local state
      setNotifications([]);
      saveNotifications([]);
    } catch (error) {
      logger.error('Error clearing all notifications', error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }, [saveNotifications]);

  const refreshNotifications = useCallback(async () => {
    await loadNotifications();
  }, [loadNotifications]);

  const unreadCount = useMemo(() => {
    return notifications.filter(notification => !notification.read).length;
  }, [notifications]);

  const value: NotificationContextType = useMemo(() => ({
    notifications,
    unreadCount,
    addNotification,
    markAsRead,
    markAllAsRead,
    removeNotification,
    clearAllNotifications,
    refreshNotifications,
    isLoading,
  }), [
    notifications,
    unreadCount,
    addNotification,
    markAsRead,
    markAllAsRead,
    removeNotification,
    clearAllNotifications,
    refreshNotifications,
    isLoading,
  ]);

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