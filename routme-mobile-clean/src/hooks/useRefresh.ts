import React, { useState, useCallback } from 'react';
import { RefreshControl } from 'react-native';
import { useTheme } from '@contexts/ThemeContext';

interface UseRefreshReturn {
  refreshing: boolean;
  refreshControl: React.ReactElement;
  handleRefresh: () => Promise<void>;
}

export const useRefresh = (onRefresh: () => Promise<void>): UseRefreshReturn => {
  const [refreshing, setRefreshing] = useState(false);
  const { colors } = useTheme();

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } catch (error) {
      console.error('Refresh failed:', error);
    } finally {
      setRefreshing(false);
    }
  }, [onRefresh]);

  const refreshControl = React.createElement(RefreshControl, {
    refreshing,
    onRefresh: handleRefresh,
    colors: [colors.primary],
    tintColor: colors.primary,
    progressBackgroundColor: colors.background,
  });

  return {
    refreshing,
    refreshControl,
    handleRefresh,
  };
}; 