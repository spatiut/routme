import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme, View, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logger } from '@services/logger';

type ThemeMode = 'light' | 'dark' | 'system';

interface Theme {
  primary: string;
  primaryLight: string;
  background: string;
  card: string;
  text: string;
  textSecondary: string;
  border: string;
  notification: string;
  tabBar: string;
  tabBarActive: string;
  tabBarInactive: string;
  switchTrack: string;
  switchThumb: string;
  switchActive: string;
  error: string;
  success: string;
}

interface ThemeContextType {
  isDarkMode: boolean;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  colors: Theme;
}

const lightTheme: Theme = {
  primary: '#4F46E5',
  primaryLight: '#818CF8',
  background: '#FFFFFF',
  card: '#F3F4F6',
  text: '#111827',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  notification: '#EF4444',
  tabBar: '#FFFFFF',
  tabBarActive: '#4F46E5',
  tabBarInactive: '#6B7280',
  switchTrack: '#E5E7EB',
  switchThumb: '#FFFFFF',
  switchActive: '#4F46E5',
  error: '#EF4444',
  success: '#10B981',
};

const darkTheme: Theme = {
  primary: '#818CF8',
  primaryLight: '#A5B4FC',
  background: '#111827',
  card: '#1F2937',
  text: '#F9FAFB',
  textSecondary: '#9CA3AF',
  border: '#374151',
  notification: '#F87171',
  tabBar: '#1F2937',
  tabBarActive: '#818CF8',
  tabBarInactive: '#9CA3AF',
  switchTrack: '#374151',
  switchThumb: '#1F2937',
  switchActive: '#818CF8',
  error: '#F87171',
  success: '#34D399',
};

const ThemeContext = createContext<ThemeContextType>({
  isDarkMode: false,
  themeMode: 'light',
  setThemeMode: async () => {},
  colors: lightTheme,
});

const THEME_STORAGE_KEY = '@routme/theme_mode';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemColorScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('light');
  const [isInitialized, setIsInitialized] = useState(false);

  const isDarkMode = themeMode === 'system'
    ? systemColorScheme === 'dark'
    : themeMode === 'dark';

  const colors = isDarkMode ? darkTheme : lightTheme;

  useEffect(() => {
    const initTheme = async () => {
      try {
        const savedThemeMode = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (savedThemeMode) {
          setThemeModeState(savedThemeMode as ThemeMode);
        }
      } catch (error) {
        logger.error('Failed to load theme mode', error as Error);
      } finally {
        setIsInitialized(true);
      }
    };

    initTheme();
  }, []);

  const setThemeMode = async (mode: ThemeMode) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
      setThemeModeState(mode);
    } catch (error) {
      logger.error('Failed to save theme mode', error as Error);
    }
  };

  const contextValue = {
    isDarkMode,
    themeMode,
    setThemeMode,
    colors,
  };

  if (!isInitialized) {
    return (
      <ThemeContext.Provider value={contextValue}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: lightTheme.background }}>
          <ActivityIndicator size="large" color={lightTheme.primary} />
        </View>
      </ThemeContext.Provider>
    );
  }

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}; 