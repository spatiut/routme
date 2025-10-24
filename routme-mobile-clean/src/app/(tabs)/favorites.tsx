import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, StatusBar, Image, ActivityIndicator } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@contexts/ThemeContext';
import Constants from 'expo-constants';
import { authService } from '@/lib/serviceInstances';
import { useToast } from '@contexts/ToastContext';
import { RefreshableFlatList } from '@/components/RefreshableFlatList';
import { NotLoggedInView } from '@/components/ui/NotLoggedInView';
import { useAuth } from '@contexts/AuthContext';
import { AuthModal } from '@/components/modals/AuthModal';

interface FavoriteVehicle {
  id: number;
  brand: string;
  model: string;
  pricePerDay: number;
  vehiclePlate: string;
  image: string;
  formattedAddress: string;
}

export default function FavoritesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { showToast } = useToast();
  const { isAuthenticated } = useAuth();
  const [favorites, setFavorites] = useState<FavoriteVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authVisible, setAuthVisible] = useState(false);

  const fetchFavorites = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      console.log('Fetching favorites...');
      const response = await authService.getFavorites();
      console.log('Favorites response:', response);
      
      if (Array.isArray(response)) {
        console.log('Setting favorites:', response);
        setFavorites(response);
      } else {
        console.error('Invalid response format:', response);
        setFavorites([]);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setError(errorMessage);
      console.error('Error fetching favorites:', error);
      showToast('Favoriler yüklenirken bir hata oluştu', 'error');
      setFavorites([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const loadData = async () => {
        if (!isActive || !isAuthenticated) return;
        console.log('Screen focused, fetching favorites...');
        await fetchFavorites();
      };

      loadData();

      return () => {
        isActive = false;
      };
    }, [fetchFavorites, isAuthenticated])
  );

  const handleRefresh = useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }

    try {
      setError(null);
      console.log('Refreshing favorites...');
      await fetchFavorites();
    } catch (error) {
      if (error instanceof Error && !error.message.includes('401')) {
        const errorMessage = error.message;
        setError(errorMessage);
        console.error('Failed to refresh favorites:', error);
        showToast('Favoriler yenilenirken bir hata oluştu', 'error');
      }
    }
  }, [fetchFavorites, isAuthenticated]);

  const handleRemoveFavorite = async (vehicleId: number) => {
    try {
      await authService.removeFavorite(vehicleId);
      setFavorites(prev => prev.filter(v => v.id !== vehicleId));
      showToast('Araç favorilerden kaldırıldı', 'success');
    } catch (error) {
      console.error('Error removing favorite:', error);
      showToast('Favori kaldırılırken bir hata oluştu', 'error');
    }
  };

  const renderVehicle = ({ item }: { item: FavoriteVehicle }) => {
    console.log('Rendering vehicle:', item);
    return (
      <TouchableOpacity
        style={[styles.vehicleCard, { backgroundColor: theme.colors.card }]}
        onPress={() => router.push(`/(tabs)/vehicle/${item.id}` as any)}
      >
        <View style={styles.vehicleImageContainer}>
          <Image 
            source={{ uri: item.image }} 
            style={styles.vehicleImage}
            resizeMode="cover"
          />
          <TouchableOpacity
            style={styles.favoriteButton}
            onPress={() => handleRemoveFavorite(item.id)}
          >
            <Ionicons name="heart" size={24} color="#FF3B30" />
          </TouchableOpacity>
        </View>
        <View style={styles.vehicleInfo}>
          <Text style={[styles.vehicleName, { color: theme.colors.text }]}>
            {item.brand} {item.model}
          </Text>
          <Text style={[styles.vehiclePrice, { color: theme.colors.primary }]}>
            ₺{item.pricePerDay}/gün
          </Text>
          <View style={styles.vehicleDetails}>
            <Text style={[styles.vehicleDetail, { color: theme.colors.textSecondary }]}>
              {item.vehiclePlate}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderContent = () => {
    if (!isAuthenticated) {
      return (
        <NotLoggedInView
          onLoginPress={() => setAuthVisible(true)}
          title="Favorilerinizi Görün"
          message="Beğendiğiniz araçları kaydetmek ve hızlıca erişmek için giriş yapın."
          icon="heart"
        />
      );
    }

    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.errorContainer}>
          <Text style={[styles.errorText, { color: theme.colors.textSecondary }]}>
            {error}
          </Text>
        </View>
      );
    }

    if (favorites.length === 0) {
      return (
        <View style={[styles.emptyContainer, { backgroundColor: theme.colors.card }]}>
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            Henüz favori araç bulunmuyor.
          </Text>
        </View>
      );
    }

    return (
      <RefreshableFlatList
        data={favorites}
        renderItem={renderVehicle}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.vehiclesList}
        showsVerticalScrollIndicator={false}
        onRefresh={handleRefresh}
      />
    );
  };

  console.log('Current favorites state:', favorites);
  console.log('Loading state:', loading);
  console.log('Error state:', error);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar 
        barStyle={theme.colors.background === '#111827' ? 'light-content' : 'dark-content'} 
        backgroundColor={theme.colors.background} 
      />
      <View style={[styles.header, { backgroundColor: theme.colors.background }]}>
        <View style={styles.headerSpacer} />
        <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
          Favoriler
        </Text>
        <View style={styles.headerSpacer} />
      </View>
      
      {renderContent()}
      <AuthModal
        visible={authVisible}
        onClose={() => setAuthVisible(false)}
        onSuccess={() => {
          setAuthVisible(false);
          fetchFavorites();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    paddingTop: Platform.OS === 'ios' ? Constants.statusBarHeight + 8 : 16,
    paddingBottom: 16,
    position: 'relative',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    lineHeight: 32,
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorContainer: {
    flex: 1,
    margin: 16,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
  },
  emptyContainer: {
    flex: 1,
    margin: 16,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  vehiclesList: {
    padding: 16,
    gap: 16,
  },
  vehicleCard: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  vehicleImageContainer: {
    width: '100%',
    height: 200,
    position: 'relative',
  },
  vehicleImage: {
    width: '100%',
    height: '100%',
  },
  favoriteButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  vehicleInfo: {
    padding: 16,
    gap: 8,
  },
  vehicleName: {
    fontSize: 18,
    fontWeight: '600',
  },
  vehiclePrice: {
    fontSize: 16,
    fontWeight: '600',
  },
  vehicleDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  vehicleDetail: {
    fontSize: 14,
  },
  headerSpacer: {
    position: 'absolute',
    width: 16,
    height: '100%',
  },
});