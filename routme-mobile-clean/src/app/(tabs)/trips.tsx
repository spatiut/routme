import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  StatusBar,
  Image,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@contexts/ThemeContext';
import Constants from 'expo-constants';
import { bookingService, vehicleService } from '@/lib/serviceInstances';
import { useToast } from '@contexts/ToastContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Booking, Vehicle } from '@/services/api/types';
import { BookingDetailsModal } from '@/components/modals/booking/BookingDetailsModal';
import { RefreshableFlatList } from '@/components/RefreshableFlatList';
import { NotLoggedInView } from '@/components/ui/NotLoggedInView';
import { useAuth } from '@contexts/AuthContext';
import { AuthModal } from '@/components/modals/AuthModal';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - 32; // Full width minus padding

interface BookingWithVehicle extends Booking {
  vehicle?: Vehicle;
}

export default function TripsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { isAuthenticated } = useAuth();
  const [trips, setTrips] = useState<BookingWithVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<BookingWithVehicle | null>(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [authVisible, setAuthVisible] = useState(false);

  const fetchVehicleDetails = async (vehicleId: number): Promise<Vehicle | undefined> => {
    try {
      const vehicle = await vehicleService.getVehicleById(vehicleId);
      return vehicle;
    } catch (error) {
      console.error('Error fetching vehicle details:', error);
      return undefined;
    }
  };

  const fetchTrips = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const response = await bookingService.getRenterActiveBookings();
      console.log('Trips response:', response);
      
      // Fetch vehicle details for each booking
      const tripsWithVehicles = await Promise.all(
        response.map(async (booking) => {
          const vehicle = await fetchVehicleDetails(booking.vehicleId);
          return { ...booking, vehicle };
        })
      );
      
      setTrips(tripsWithVehicles);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setError(errorMessage);
      console.error('Error fetching trips:', error);
      showToast('Seyahatler yüklenirken bir hata oluştu', 'error');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const loadData = async () => {
        if (!isActive || !isAuthenticated) return;
        await fetchTrips();
      };

      loadData();

      return () => {
        isActive = false;
      };
    }, [fetchTrips, isAuthenticated])
  );

  const handleRefresh = useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }

    try {
      setError(null);
      await fetchTrips();
    } catch (error) {
      if (error instanceof Error && !error.message.includes('401')) {
        const errorMessage = error.message;
        setError(errorMessage);
        console.error('Failed to refresh trips:', error);
        showToast('Seyahatler yenilenirken bir hata oluştu', 'error');
      }
    }
  }, [fetchTrips, isAuthenticated]);

  const getStatusColor = (status: Booking['status']) => {
    switch (status) {
      case 'pending':
        return '#F59E0B';
      case 'approved':
        return '#10B981';
      case 'cancelled':
        return '#EF4444';
      case 'rejected':
        return '#EF4444';
      default:
        return theme.colors.textSecondary;
    }
  };

  const getStatusText = (status: Booking['status']) => {
    switch (status) {
      case 'pending':
        return 'Onay Bekliyor';
      case 'approved':
        return 'Onaylandı';
      case 'cancelled':
        return 'İptal Edildi';
      case 'rejected':
        return 'Reddedildi';
      default:
        return status;
    }
  };

  const getStatusExplanation = (booking: BookingWithVehicle) => {
    switch (booking.status) {
      case 'pending':
        return 'Araç sahibinin onaylaması bekleniyor';
      case 'approved':
        return 'Rezervasyonunuz onaylandı';
      case 'cancelled':
        return 'Rezervasyon iptal edildi';
      case 'rejected':
        return booking.hostRejectReason 
          ? `Araç sahibiniz rezervasyon talebinizi reddetti: ${booking.hostRejectReason}`
          : 'Araç sahibiniz rezervasyon talebinizi reddetti';
      default:
        return '';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const handleBookingPress = (booking: BookingWithVehicle) => {
    setSelectedBooking(booking);
    setIsModalVisible(true);
  };

  const renderTrip = ({ item }: { item: BookingWithVehicle }) => (
    <TouchableOpacity
      style={[styles.tripCard, { backgroundColor: theme.colors.card }]}
      onPress={() => handleBookingPress(item)}
    >
      <View style={styles.tripImageContainer}>
        <Image 
          source={{ 
            uri: item.vehicle?.imageUrls?.[0] || 
            `https://via.placeholder.com/300x200?text=${item.vehicleBrand}+${item.vehicleModel}` 
          }} 
          style={styles.tripImage}
          resizeMode="cover"
        />
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>
            {getStatusText(item.status)}
          </Text>
        </View>
      </View>
      <View style={styles.tripInfo}>
        <Text style={[styles.vehicleName, { color: theme.colors.text }]}>
          {item.vehicleBrand} {item.vehicleModel}
        </Text>
        <View style={styles.dateContainer}>
          <View style={styles.dateItem}>
            <Ionicons name="calendar-outline" size={16} color={theme.colors.textSecondary} />
            <Text style={[styles.dateText, { color: theme.colors.textSecondary }]}>
              {formatDate(item.startDate)}
            </Text>
          </View>
          <View style={styles.dateItem}>
            <Ionicons name="calendar-outline" size={16} color={theme.colors.textSecondary} />
            <Text style={[styles.dateText, { color: theme.colors.textSecondary }]}>
              {formatDate(item.endDate)}
            </Text>
          </View>
        </View>
        <View style={styles.priceContainer}>
          <Text style={[styles.priceLabel, { color: theme.colors.textSecondary }]}>
            Toplam Tutar
          </Text>
          <Text style={[styles.priceValue, { color: theme.colors.primary }]}>
            ₺{item.totalPrice}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyComponent = () => {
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

    return (
      <View style={[styles.emptyContainer, { backgroundColor: theme.colors.card }]}>
        <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
          Henüz seyahat bulunmuyor.
        </Text>
      </View>
    );
  };

  const renderContent = () => {
    if (!isAuthenticated) {
      return (
        <NotLoggedInView
          onLoginPress={() => setAuthVisible(true)}
          title="Seyahatlerinizi Görün"
          message="Rezervasyonlarınızı takip etmek, seyahat geçmişinizi görüntülemek ve araç detaylarına erişmek için giriş yapın."
          icon="map"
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

    if (trips.length === 0) {
      return renderEmptyComponent();
    }

    return (
      <RefreshableFlatList
        data={trips}
        renderItem={renderTrip}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.tripsList}
        showsVerticalScrollIndicator={false}
        onRefresh={handleRefresh}
      />
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar 
        barStyle={theme.colors.background === '#111827' ? 'light-content' : 'dark-content'} 
        backgroundColor={theme.colors.background} 
      />
      <View style={[styles.header, { backgroundColor: theme.colors.background }]}>
        <View style={styles.headerSpacer} />
        <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
          Seyahatlerim
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      {renderContent()}

      <BookingDetailsModal
        visible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
        booking={selectedBooking}
      />
      <AuthModal
        visible={authVisible}
        onClose={() => setAuthVisible(false)}
        onSuccess={() => {
          setAuthVisible(false);
          fetchTrips();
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
  tripsList: {
    padding: 16,
    gap: 16,
  },
  tripCard: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  tripImageContainer: {
    width: '100%',
    height: 200,
    position: 'relative',
  },
  tripImage: {
    width: '100%',
    height: '100%',
  },
  statusBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  tripInfo: {
    padding: 16,
    gap: 12,
  },
  vehicleName: {
    fontSize: 18,
    fontWeight: '600',
  },
  dateContainer: {
    flexDirection: 'row',
    gap: 16,
  },
  dateItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    fontSize: 14,
  },
  priceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: 14,
  },
  priceValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  headerSpacer: {
    position: 'absolute',
    width: 16,
    height: '100%',
  },
});