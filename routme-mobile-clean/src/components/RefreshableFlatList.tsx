import React, { useState, useCallback } from 'react';
import { FlatList, RefreshControl, FlatListProps } from 'react-native';
import { useTheme } from '@contexts/ThemeContext';

interface RefreshableFlatListProps<T> extends Omit<FlatListProps<T>, 'refreshControl'> {
  onRefresh: () => Promise<void>;
}

export function RefreshableFlatList<T>({ 
  onRefresh, 
  ...props 
}: RefreshableFlatListProps<T>) {
  const [refreshing, setRefreshing] = useState(false);
  const theme = useTheme();

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }, [onRefresh]);

  return (
    <FlatList
      {...props}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          colors={[theme.colors.primary]}
          tintColor={theme.colors.primary}
        />
      }
    />
  );
} 