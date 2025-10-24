import React, { createContext, useContext, useState, useCallback } from 'react';
import { logger } from '../services/logger';

interface RefreshContextType {
  isRefreshing: boolean;
  refresh: () => Promise<void>;
  setRefreshing: (refreshing: boolean) => void;
}

const RefreshContext = createContext<RefreshContextType | undefined>(undefined);

export const RefreshProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isRefreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    if (isRefreshing) return; // Prevent multiple simultaneous refreshes
    
    try {
      setRefreshing(true);
      logger.info('Global refresh started');
      
      // Add your global refresh logic here
      // For example, refresh user data, notifications, etc.
      
      logger.info('Global refresh completed');
    } catch (error) {
      logger.error('Global refresh failed', error instanceof Error ? error : new Error(String(error)));
    } finally {
      setRefreshing(false);
    }
  }, [isRefreshing]);

  return (
    <RefreshContext.Provider value={{ isRefreshing, refresh, setRefreshing }}>
      {children}
    </RefreshContext.Provider>
  );
};

export const useRefresh = () => {
  const context = useContext(RefreshContext);
  if (context === undefined) {
    throw new Error('useRefresh must be used within a RefreshProvider');
  }
  return context;
}; 