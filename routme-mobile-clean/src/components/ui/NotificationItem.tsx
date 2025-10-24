import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@contexts/ThemeContext';
import { ServerNotification } from '@services/api/notification.service';

interface NotificationItemProps {
  notification: ServerNotification;
  onPress: (notification: ServerNotification) => void;
  onDelete: (id: string) => void;
}

export const NotificationItem: React.FC<NotificationItemProps> = ({
  notification,
  onPress,
  onDelete,
}) => {
  const { colors } = useTheme();

  const getIcon = () => {
    switch (notification.type) {
      case 'booking_request':
      case 'booking_accepted':
      case 'booking_rejected':
      case 'booking_cancelled':
      case 'booking_completed':
        return 'car-outline';
      case 'chat_message':
        return 'chatbubble-outline';
      case 'system_update':
        return 'information-circle-outline';
      case 'payment_received':
      case 'payment_failed':
        return 'card-outline';
      case 'review_received':
        return 'star-outline';
      case 'vehicle_approved':
      case 'vehicle_rejected':
        return 'car-sport-outline';
      case 'document_expiring':
        return 'document-outline';
      case 'safety_alert':
        return 'warning-outline';
      default:
        return 'notifications-outline';
    }
  };

  const getIconColor = () => {
    switch (notification.type) {
      case 'booking_request':
      case 'booking_accepted':
      case 'booking_completed':
        return '#34C759';
      case 'booking_rejected':
      case 'booking_cancelled':
        return '#FF3B30';
      case 'chat_message':
        return '#007AFF';
      case 'system_update':
        return '#FF9500';
      case 'payment_received':
        return '#34C759';
      case 'payment_failed':
        return '#FF3B30';
      case 'review_received':
        return '#FFCC00';
      case 'vehicle_approved':
        return '#34C759';
      case 'vehicle_rejected':
        return '#FF3B30';
      case 'document_expiring':
        return '#FF9500';
      case 'safety_alert':
        return '#FF3B30';
      default:
        return colors.primary;
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Şimdi';
    if (minutes < 60) return `${minutes} dakika önce`;
    if (hours < 24) return `${hours} saat önce`;
    if (days < 7) return `${days} gün önce`;
    
    return date.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
    });
  };

  return (
    <TouchableOpacity
      style={[
        styles.container,
        {
          backgroundColor: notification.read ? colors.card : colors.primary + '10',
          borderLeftColor: notification.read ? 'transparent' : getIconColor(),
        },
      ]}
      onPress={() => onPress(notification)}
      activeOpacity={0.7}
    >
      <View style={styles.iconContainer}>
        <Ionicons name={getIcon() as any} size={24} color={getIconColor()} />
      </View>
      
      <View style={styles.content}>
        <Text
          style={[
            styles.title,
            {
              color: colors.text,
              fontWeight: notification.read ? 'normal' : '600',
            },
          ]}
          numberOfLines={2}
        >
          {notification.title}
        </Text>
        
        <Text
          style={[styles.body, { color: colors.textSecondary }]}
          numberOfLines={3}
        >
          {notification.body}
        </Text>

        {/* Show booking dates if present */}
        {notification.data?.startDate && (
          <Text style={[styles.time, { color: colors.textSecondary }]}> 
            {new Date(notification.data.startDate).toLocaleDateString('tr-TR', { year: 'numeric', month: 'long', day: 'numeric' })}
            {notification.data.endDate ? ` - ${new Date(notification.data.endDate).toLocaleDateString('tr-TR', { year: 'numeric', month: 'long', day: 'numeric' })}` : ''}
          </Text>
        )}
        {/* Fallback to timestamp if no booking date */}
        {!notification.data?.startDate && (
          <Text style={[styles.time, { color: colors.textSecondary }]}> 
            {formatTime(notification.timestamp)}
          </Text>
        )}
      </View>

      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => onDelete(notification.id)}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="close" size={16} color={colors.textSecondary} />
      </TouchableOpacity>

      {!notification.read && (
        <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 12,
    borderLeftWidth: 3,
    position: 'relative',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  content: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 16,
    lineHeight: 20,
  },
  body: {
    fontSize: 14,
    lineHeight: 18,
  },
  time: {
    fontSize: 12,
    marginTop: 4,
  },
  deleteButton: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  unreadDot: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
}); 