import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@contexts/ThemeContext';
import { useNotifications } from '@contexts/NotificationContext';

interface NotificationBadgeProps {
  size?: 'small' | 'medium' | 'large';
  showCount?: boolean;
  maxCount?: number;
}

export const NotificationBadge: React.FC<NotificationBadgeProps> = ({
  size = 'medium',
  showCount = true,
  maxCount = 99,
}) => {
  const { colors } = useTheme();
  const { unreadCount } = useNotifications();

  if (unreadCount === 0) return null;

  const getSize = () => {
    switch (size) {
      case 'small':
        return { container: 16, text: 10 };
      case 'large':
        return { container: 24, text: 14 };
      default:
        return { container: 20, text: 12 };
    }
  };

  const { container, text } = getSize();
  const displayCount = unreadCount > maxCount ? `${maxCount}+` : unreadCount.toString();

  return (
    <View
      style={[
        styles.container,
        {
          width: container,
          height: container,
          borderRadius: container / 2,
          backgroundColor: colors.error || '#FF3B30',
        },
      ]}
    >
      {showCount && (
        <Text
          style={[
            styles.text,
            {
              fontSize: text,
              color: 'white',
            },
          ]}
        >
          {displayCount}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 16,
    minHeight: 16,
  },
  text: {
    fontWeight: 'bold',
    textAlign: 'center',
  },
}); 