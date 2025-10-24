import React, { useState } from 'react';
import { ScrollView, RefreshControl, ScrollViewProps, Platform, StatusBar } from 'react-native';
import { useTheme } from '@contexts/ThemeContext';

interface RefreshableScrollViewProps extends ScrollViewProps {
  onRefresh?: () => Promise<void>;
}

export const RefreshableScrollView: React.FC<RefreshableScrollViewProps> = ({
  children,
  onRefresh,
  ...props
}) => {
  const [refreshing, setRefreshing] = useState(false);
  const theme = useTheme();

  const handleRefresh = async () => {
    if (onRefresh) {
      setRefreshing(true);
      try {
        await onRefresh();
      } finally {
        setRefreshing(false);
      }
    }
  };

  const statusBarHeight = StatusBar.currentHeight || 0;
  const dynamicIslandOffset = Platform.OS === 'ios' ? 60 : 0;
  const progressOffset = statusBarHeight + dynamicIslandOffset;

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
            progressBackgroundColor={theme.colors.background}
            progressViewOffset={progressOffset}
          />
        ) : undefined
      }
      {...props}
    >
      {children}
    </ScrollView>
  );
}; 