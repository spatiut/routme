// app/_layout.tsx
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '@contexts/AuthContext';
import { LoadingProvider } from '@contexts/LoadingContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { ThemeProvider } from '@contexts/ThemeContext';
import { RefreshProvider } from '../contexts/RefreshContext';
import { SearchProvider } from '@contexts/SearchContext';
import { NotificationProvider } from '@contexts/NotificationContext';
import 'react-native-gesture-handler';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/* ✅ ThemeProvider en dışta */}
      <ThemeProvider>
        <SafeAreaProvider>
          <ToastProvider>
            <LoadingProvider>
              <RefreshProvider>
                <AuthProvider>
                  <SearchProvider>
                    <NotificationProvider>
                    <Stack>
                      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                    </Stack>
                    </NotificationProvider>
                  </SearchProvider>
                </AuthProvider>
              </RefreshProvider>
            </LoadingProvider>
          </ToastProvider>
        </SafeAreaProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}