import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  Platform,
  StatusBar,
  TouchableOpacity,
  Text,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useTheme } from '@contexts/ThemeContext';
import { useSearch } from '@contexts/SearchContext';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { VehicleService, VehicleSearchParams } from '@/services/api/vehicle.service';
import { Vehicle } from '@/services/api/types';
import { vehicleService } from '@/lib/serviceInstances';
import { authService } from '@/lib/serviceInstances';
import { useToast } from '@contexts/ToastContext';
import { RefreshableFlatList } from '@/components/RefreshableFlatList';
import { formatDateToTurkeyTimezone } from '@/utils/timezone';

interface SearchFilters {
  location: string;
  pickupDate: Date;
  pickupTime: string;
  dropoffDate: Date;
  dropoffTime: string;
  latitude?: number;
  longitude?: number;
  placeId?: string;
}

const SearchScreen = () => {
  const theme = useTheme();
  const router = useRouter();
  const { filters, isSearching } = useSearch();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { showToast } = useToast();
  const [favoriteVehicles, setFavoriteVehicles] = useState<number[]>([]);

  // If theme is not ready yet, show loading
  if (!theme) {
    // Eğer colorScheme henüz gelmediyse, geçici bir loading göster
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  const { colors } = theme;

  const fetchVehicles = async () => {
    if (!filters.location) {
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      console.log('Fetching vehicles with filters:', filters);
      
      const searchParams: VehicleSearchParams = {
        pickupDate: formatDateToTurkeyTimezone(filters.pickupDate),
        pickupTime: filters.pickupTime,
        dropoffDate: formatDateToTurkeyTimezone(filters.dropoffDate),
        dropoffTime: filters.dropoffTime,
      };

      // Add location filters if available
      if (filters.location) {
        searchParams.city = filters.city?.toLowerCase() || '';
        searchParams.district = filters.district?.toLowerCase() || '';
        searchParams.neighborhood = filters.neighborhood?.toLowerCase() || '';
      }

      // Add coordinates if available
      if (filters.latitude && filters.longitude) {
        searchParams.latitude = filters.latitude.toString();
        searchParams.longitude = filters.longitude.toString();
        searchParams.placeId = 'current-location';
      }

      console.log('Search params:', searchParams);
      console.log('Original dates from filters:', {
        pickupDate: filters.pickupDate,
        dropoffDate: filters.dropoffDate,
        formattedPickupDate: searchParams.pickupDate,
        formattedDropoffDate: searchParams.dropoffDate
      });
      
      const response = await vehicleService.searchVehicles(searchParams);
      
      console.log('Search Response:', response);
      console.log('Vehicles Data:', response.data);
      
      setVehicles(response.data || []);
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch vehicles. Please try again.';
      setError(errorMessage);
      console.error('Error fetching vehicles:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadFavorites = async () => {
    try {
      const response = await authService.getFavorites();
      setFavoriteVehicles(response.map(v => v.id));
    } catch (error) {
      console.error('Error loading favorites:', error);
    }
  };

  useEffect(() => {
    fetchVehicles();
    loadFavorites();
  }, [filters]);

  const handleFavorite = async (vehicleId: number) => {
    try {
      if (favoriteVehicles.includes(vehicleId)) {
        await authService.removeFavorite(vehicleId);
        setFavoriteVehicles(prev => prev.filter(id => id !== vehicleId));
        showToast('Araç favorilerden kaldırıldı', 'success');
      } else {
        await authService.addFavorite(vehicleId);
        setFavoriteVehicles(prev => [...prev, vehicleId]);
        showToast('Araç favorilere eklendi', 'success');
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
      showToast('İşlem sırasında bir hata oluştu', 'error');
    }
  };

  const handleRefresh = async () => {
    try {
      setError(null);
      await Promise.all([
        fetchVehicles(),
        loadFavorites()
      ]);
    } catch (error) {
      if (error instanceof Error && !error.message.includes('401')) {
        const errorMessage = error.message;
        setError(errorMessage);
        console.error('Failed to refresh search results:', error);
        showToast('Arama sonuçları yenilenirken bir hata oluştu', 'error');
      }
    }
  };

  const renderHeader = () => (
    <View style={[styles.header, { backgroundColor: colors.background }]}>
      <TouchableOpacity 
        style={styles.backButton} 
        onPress={() => router.back()}
      >
        <Ionicons name="arrow-back" size={24} color={colors.text} />
      </TouchableOpacity>
      <Text style={[styles.headerTitle, { color: colors.text }]}>
        Arama Sonuçları
      </Text>
      <View style={styles.headerSpacer} />
    </View>
  );

  const renderSearchFilters = () => (
    <View style={[styles.filtersContainer, { backgroundColor: colors.card }]}>
      <View style={styles.filterRow}>
        <Ionicons name="location-outline" size={20} color={colors.text} />
        <Text style={[styles.filterText, { color: colors.text }]}>
          {filters.location}
        </Text>
      </View>
      <View style={styles.filterRow}>
        <Ionicons name="calendar-outline" size={20} color={colors.text} />
        <Text style={[styles.filterText, { color: colors.text }]}>
          {filters.pickupDate.toLocaleDateString()} {filters.pickupTime}
        </Text>
      </View>
      <View style={styles.filterRow}>
        <Ionicons name="calendar-outline" size={20} color={colors.text} />
        <Text style={[styles.filterText, { color: colors.text }]}>
          {filters.dropoffDate.toLocaleDateString()} {filters.dropoffTime}
        </Text>
      </View>
    </View>
  );

  const renderVehicle = ({ item }: { item: Vehicle }) => (
    <TouchableOpacity 
      style={[styles.vehicleCard, { backgroundColor: colors.card }]}
      onPress={() => router.push(`/(tabs)/vehicle/${item.id}` as any)}
    >
      <View style={styles.vehicleImageContainer}>
        <Image 
          source={{ uri: item.imageUrls[0] }} 
          style={styles.vehicleImage}
          resizeMode="cover"
        />
        <TouchableOpacity
          style={styles.favoriteButton}
          onPress={() => handleFavorite(item.id)}
        >
          <Ionicons 
            name={favoriteVehicles.includes(item.id) ? "heart" : "heart-outline"} 
            size={24} 
            color={favoriteVehicles.includes(item.id) ? "#FF3B30" : colors.text} 
          />
        </TouchableOpacity>
      </View>
      <View style={styles.vehicleInfo}>
        <Text style={[styles.vehicleName, { color: colors.text }]}>
          {item.brand} {item.model}
        </Text>
        <Text style={[styles.vehiclePrice, { color: colors.primary }]}>
          ₺{item.pricePerDay}/gün
        </Text>
        <View style={styles.vehicleDetails}>
          <Text style={[styles.vehicleDetail, { color: colors.textSecondary }]}>
            {item.vehiclePlate}
          </Text>
          <Text style={[styles.vehicleDetail, { color: colors.textSecondary }]}>
            {item.formattedAddress}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyComponent = () => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.errorContainer}>
          <Text style={[styles.errorText, { color: colors.textSecondary }]}>
            {error}
          </Text>
        </View>
      );
    }

    return (
      <View style={[styles.emptyContainer, { backgroundColor: colors.card }]}>
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
          Arama kriterlerinize uygun araç bulunamadı.
        </Text>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar 
        barStyle={colors.background === '#111827' ? 'light-content' : 'dark-content'} 
        backgroundColor={colors.background} 
      />
      {renderHeader()}
      {renderSearchFilters()}
      
      <RefreshableFlatList
        data={vehicles}
        renderItem={renderVehicle}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.vehiclesList}
        showsVerticalScrollIndicator={false}
        onRefresh={handleRefresh}
        ListEmptyComponent={renderEmptyComponent}
      />
    </View>
  );
};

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
  backButton: {
    position: 'absolute',
    left: 16,
    top: 62,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    width: 32,
    height: 32,
  },
  headerSpacer: {
    position: 'absolute',
    right: 16,
    width: 16,
    height: '100%',
  },
  filtersContainer: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterText: {
    fontSize: 14,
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
    gap: 4,
  },
  vehicleDetail: {
    fontSize: 14,
  },
});

export default SearchScreen; 