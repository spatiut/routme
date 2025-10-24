import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Platform,
  StatusBar,
  TouchableOpacity,
  Text,
  ActivityIndicator,
  Image,
  ScrollView,
  Modal,
  Dimensions,
  KeyboardAvoidingView,
  Animated,
  RefreshControl,
} from 'react-native';
import { useTheme } from '@contexts/ThemeContext';
import { useRouter, useFocusEffect } from 'expo-router';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { vehicleService, bookingService, authService } from '@/lib/serviceInstances';
import { Vehicle, Booking } from '@/services/api/types';
import { useToast } from '@contexts/ToastContext';
import { ListVehicleModal } from '@/components/modals/ListVehicleModal';
import { RefreshableScrollView } from '@/components/RefreshableScrollView';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookingDetailsModal } from '@/components/modals/booking/BookingDetailsModal';
import { RenterReviewModal } from '@/components/modals/booking/RenterReviewModal';
import { EditVehicleModal } from '@/components/modals/EditVehicleModal';
import { BookingsModal } from '@/components/modals/booking/BookingsModal';
import { NotLoggedInView } from '@/components/ui/NotLoggedInView';
import { useAuth } from '@contexts/AuthContext';
import { AuthModal } from '@/components/modals/AuthModal';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - 32;

interface Stats {
  totalEarnings: number;
  activeBookings: number;
  averageRating: number;
}

interface HostProfile {
  hostName: string;
  profilePhotoUrl?: string;
  totalEarnings: number;
  totalTrips: number;
  identityStatus: 'pending' | 'approved' | 'rejected';
  identityRejectReason?: string;
  isBankInfoFilled: boolean;
  averageRating: number;
  reviewCount: number;
}

interface VehicleWithStats extends Vehicle {
  pendingRequests?: number;
  activeBookings?: number;
  archivedBookings?: number;
}

interface VehicleBookingsResponse {
  active: Booking[];
  archived: Booking[];
}

interface VehicleBookingsApiResponse {
  data: VehicleBookingsResponse;
  status: number;
  url: string;
}

const MyVehiclesScreen = () => {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { isAuthenticated } = useAuth();
  const [vehicles, setVehicles] = useState<VehicleWithStats[]>([]);
  const [activeBookings, setActiveBookings] = useState<Booking[]>([]);
  const [stats, setStats] = useState<Stats>({
    totalEarnings: 0,
    activeBookings: 0,
    averageRating: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isListVehicleModalVisible, setIsListVehicleModalVisible] = useState(false);
  const [hostProfile, setHostProfile] = useState<HostProfile | null>(null);
  const [hostProfileLoading, setHostProfileLoading] = useState(true);
  const [processingPickup, setProcessingPickup] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleWithStats | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isBookingModalVisible, setIsBookingModalVisible] = useState(false);
  const [isRenterModalVisible, setIsRenterModalVisible] = useState(false);
  const [vehicleBookings, setVehicleBookings] = useState<Booking[]>([]);
  const [isRateLimited, setIsRateLimited] = useState(false);
  const lastRequestTime = useRef<number>(0);
  const RATE_LIMIT_WINDOW = 60000; // 60 seconds in milliseconds
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [authVisible, setAuthVisible] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isAuthenticated) {
      fetchHostProfile();
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const loadData = async () => {
        if (!isActive || !isAuthenticated) return;
        await fetchData();
      };

      loadData();

      return () => {
        isActive = false;
      };
    }, [isAuthenticated])
  );

  useEffect(() => {
    let animationTimeout: ReturnType<typeof setTimeout>;

    if (isBookingModalVisible) {
      // Reset values before starting new animation
      fadeAnim.setValue(0);
      slideAnim.setValue(0);

      // Start animations
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // Start closing animations
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();

      // Reset values after animation completes
      animationTimeout = setTimeout(() => {
        fadeAnim.setValue(0);
        slideAnim.setValue(0);
      }, 300);
    }

    return () => {
      if (animationTimeout) {
        clearTimeout(animationTimeout);
      }
    };
  }, [isBookingModalVisible]);

  const fetchData = async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    try {
      // Check if we're rate limited
      const now = Date.now();
      if (isRateLimited && now - lastRequestTime.current < RATE_LIMIT_WINDOW) {
        const remainingTime = Math.ceil((RATE_LIMIT_WINDOW - (now - lastRequestTime.current)) / 1000);
        showToast(`Lütfen ${remainingTime} saniye bekleyin`, 'warning');
        return;
      }

      setLoading(true);
      setError(null);
      setRefreshing(true);
      lastRequestTime.current = now;

      console.log('Fetching vehicles and bookings...');
      
      // Fetch vehicles first
      const vehiclesRes = await vehicleService.getMyVehicles().catch(err => {
        if (err.response?.status === 429) {
          setIsRateLimited(true);
          throw new Error('Rate limit exceeded. Please wait 60 seconds before trying again.');
        }
        console.error('Error fetching vehicles:', err);
        throw new Error('Failed to fetch vehicles: ' + (err.message || 'Unknown error'));
      });

      // Reset rate limit flag on successful request
      setIsRateLimited(false);

      console.log('Vehicles response:', vehiclesRes);

      if (!vehiclesRes) {
        throw new Error('No vehicles data received');
      }

      // Fetch bookings for each vehicle to get counts
      const vehiclesWithCounts = await Promise.all(
        vehiclesRes.map(async (vehicle) => {
          try {
            const response = await bookingService.getVehicleBookings(vehicle.id.toString());
            console.log(`Raw response for vehicle ${vehicle.id}:`, JSON.stringify(response, null, 2));
            
            if (!response) {
              console.error(`No response for vehicle ${vehicle.id}`);
              return {
                ...vehicle,
                activeBookings: 0,
                archivedBookings: 0,
                pendingRequests: 0
              };
            }

            // The response is directly the object with active and archived arrays
            const bookings = response as unknown as VehicleBookingsResponse;
            console.log(`Processed bookings for vehicle ${vehicle.id}:`, JSON.stringify(bookings, null, 2));
            
            if (!bookings || !bookings.active) {
              console.error(`Invalid bookings structure for vehicle ${vehicle.id}`);
              return {
                ...vehicle,
                activeBookings: 0,
                archivedBookings: 0,
                pendingRequests: 0
              };
            }

            const activeBookings = bookings.active || [];
            const pendingCount = activeBookings.filter(booking => booking.status === 'pending').length;
            
            console.log(`Counts for vehicle ${vehicle.id}:`, {
              active: activeBookings.length,
              archived: (bookings.archived || []).length,
              pending: pendingCount
            });
            
            return {
              ...vehicle,
              activeBookings: activeBookings.length,
              archivedBookings: (bookings.archived || []).length,
              pendingRequests: pendingCount
            };
          } catch (error) {
            console.error(`Error fetching bookings for vehicle ${vehicle.id}:`, error);
            return {
              ...vehicle,
              activeBookings: 0,
              archivedBookings: 0,
              pendingRequests: 0
            };
          }
        })
      );

      setVehicles(vehiclesWithCounts);

      // Then fetch active bookings
      const bookingsRes = await bookingService.getHostActiveBookings().catch(err => {
        console.error('Error fetching bookings:', err);
        throw new Error('Failed to fetch bookings: ' + (err.message || 'Unknown error'));
      });

      console.log('Bookings response:', bookingsRes);

      if (!bookingsRes) {
        throw new Error('No bookings data received');
      }

      setActiveBookings(bookingsRes);

      // Calculate statistics
      const totalEarnings = bookingsRes.reduce((sum, booking) => 
        sum + (booking.isPaid ? Number(booking.totalPrice) : 0), 0
      );

      const ratings = bookingsRes
        .filter(booking => booking.rating !== null)
        .map(booking => booking.rating as number);

      const averageRating = ratings.length > 0
        ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
        : 0;

      setStats({
        totalEarnings,
        activeBookings: bookingsRes.length,
        averageRating,
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch data. Please try again.';
      setError(errorMessage);
      console.error('Error in fetchData:', err);
      showToast('Veriler yüklenirken bir hata oluştu: ' + errorMessage, 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchHostProfile = async () => {
    try {
      setHostProfileLoading(true);
      const profile = await authService.getHostProfile();
      console.log('Host profile:', profile);
      setHostProfile(profile);
    } catch (error) {
      console.error('Error fetching host profile:', error);
      showToast('Host profili alınamadı', 'error');
    } finally {
      setHostProfileLoading(false);
    }
  };

  const isWithinPickupWindow = (startDate: string, startTime: string) => {
    const now = new Date();
    const pickupTime = new Date(`${startDate}T${startTime}`);
    const windowStart = new Date(pickupTime.getTime() - 60 * 60 * 1000); // 1 hour before
    const windowEnd = new Date(pickupTime.getTime() + 12 * 60 * 60 * 1000); // 12 hours after
    return now >= windowStart && now <= windowEnd;
  };

  const handlePickup = async (bookingId: string) => {
    try {
      setProcessingPickup(bookingId);
      await bookingService.pickupByHost(bookingId);
      showToast('Araç teslim işlemi başarıyla tamamlandı', 'success');
      fetchData(); // Refresh the data
    } catch (error) {
      console.error('Error during pickup:', error);
      showToast('Araç teslim işlemi başarısız oldu', 'error');
    } finally {
      setProcessingPickup(null);
    }
  };

  const refreshData = async () => {
    await Promise.all([
      fetchData(),
      fetchHostProfile()
    ]);
  };

  const fetchVehicleBookings = async (vehicleId: number) => {
    try {
      const response = await bookingService.getVehicleBookings(vehicleId.toString());
      setVehicleBookings(response.data);
      return response.data;
    } catch (error) {
      console.error('Error fetching vehicle bookings:', error);
      showToast('Rezervasyonlar yüklenirken bir hata oluştu', 'error');
      return [];
    }
  };

  const onRefresh = useCallback(async () => {
    const now = Date.now();
    if (now - lastRequestTime.current < RATE_LIMIT_WINDOW) {
      const remainingTime = Math.ceil((RATE_LIMIT_WINDOW - (now - lastRequestTime.current)) / 1000);
      showToast(`Lütfen ${remainingTime} saniye bekleyin`, 'warning');
      return;
    }
    setRefreshing(true);
    await fetchData();
  }, []);

  const handleBookingsPress = async (vehicle: VehicleWithStats) => {
    try {
      setSelectedVehicle(vehicle);
      const response = await bookingService.getVehicleBookings(vehicle.id.toString()) as unknown as VehicleBookingsResponse;
      console.log('Raw vehicle bookings response:', JSON.stringify(response, null, 2));
      
      // Handle the response based on its structure
      let allBookings: Booking[] = [];
      
      if (response) {
        // The response is directly the object with active and archived arrays
        allBookings = [
          ...(response.active || []),
          ...(response.archived || [])
        ];

        // Update the vehicle with booking counts
        const updatedVehicles = vehicles.map(v => {
          if (v.id === vehicle.id) {
            return {
              ...v,
              activeBookings: response.active?.length || 0,
              archivedBookings: response.archived?.length || 0
            };
          }
          return v;
        });
        setVehicles(updatedVehicles);
      }
      
      console.log('Final processed bookings:', JSON.stringify(allBookings, null, 2));
      setVehicleBookings(allBookings);
      setIsBookingModalVisible(true);
    } catch (error) {
      console.error('Error fetching vehicle bookings:', error);
      showToast('Rezervasyonlar yüklenirken bir hata oluştu', 'error');
    }
  };

  const handleCloseBookingModal = () => {
    // Start closing animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Call onClose after animation completes
      setIsBookingModalVisible(false);
    });
  };

  // If theme is not ready yet, show loading
  if (!theme) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  const { colors } = theme;

  const handleListVehicleSuccess = () => {
    setIsListVehicleModalVisible(false);
    fetchData();
  };

  const renderStatsSection = () => {
    if (hostProfileLoading || !hostProfile) {
      return (
        <View style={styles.statsContainer}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            İstatistikler
          </Text>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color={colors.primary} />
          </View>
        </View>
      );
    }

    return (
      <View style={styles.statsContainer}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          İstatistikler
        </Text>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.statsScrollContent}
        >
          <View style={[styles.statCard, { backgroundColor: colors.card }]}>
            <View style={[styles.statIconContainer, { backgroundColor: '#4CAF5015' }]}>
              <Ionicons name="wallet-outline" size={24} color="#4CAF50" />
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>
              ₺{Number(hostProfile.totalEarnings).toLocaleString('tr-TR')}
            </Text>
            <Text style={[styles.statTitle, { color: colors.textSecondary }]}>
              Toplam Kazanç
            </Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.card }]}>
            <View style={[styles.statIconContainer, { backgroundColor: '#2196F315' }]}>
              <Ionicons name="car-outline" size={24} color="#2196F3" />
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {hostProfile.totalTrips}
            </Text>
            <Text style={[styles.statTitle, { color: colors.textSecondary }]}>
              Toplam Seyahat
            </Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.card }]}>
            <View style={[styles.statIconContainer, { backgroundColor: '#FFC10715' }]}>
              <Ionicons name="star-outline" size={24} color="#FFC107" />
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {Number(hostProfile.averageRating).toFixed(1)}
            </Text>
            <Text style={[styles.statTitle, { color: colors.textSecondary }]}>
              Ortalama Puan
            </Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.card }]}>
            <View style={[styles.statIconContainer, { backgroundColor: '#9C27B015' }]}>
              <Ionicons name="chatbubble-outline" size={24} color="#9C27B0" />
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {hostProfile.reviewCount}
            </Text>
            <Text style={[styles.statTitle, { color: colors.textSecondary }]}>
              Değerlendirme
            </Text>
          </View>
        </ScrollView>
      </View>
    );
  };

  const renderActiveBookings = () => {
    if (activeBookings.length === 0) return null;

    return (
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Aktif Rezervasyonlar
        </Text>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.bookingsScrollContent}
        >
          {activeBookings.map((booking) => (
            <TouchableOpacity
              key={booking.id}
              style={[styles.bookingCard, { backgroundColor: colors.card }]}
              onPress={() => router.push(`/(tabs)/booking/${booking.id}` as any)}
            >
              <View style={styles.bookingInfo}>
                <Text style={[styles.bookingVehicleName, { color: colors.text }]}>
                  {booking.vehicleBrand} {booking.vehicleModel}
                </Text>
                <Text style={[styles.bookingDates, { color: colors.textSecondary }]}>
                  {new Date(booking.startDate).toLocaleDateString('tr-TR')} - {new Date(booking.endDate).toLocaleDateString('tr-TR')}
                </Text>
                <Text style={[styles.bookingPrice, { color: colors.primary }]}>
                  ₺{Number(booking.totalPrice).toFixed(2)}
                </Text>
                
                {!booking.isPickedUpByHost && isWithinPickupWindow(booking.startDate, booking.startTime) && (
                  <TouchableOpacity
                    style={[styles.pickupButton, { backgroundColor: colors.primary }]}
                    onPress={() => handlePickup(booking.id)}
                    disabled={processingPickup === booking.id}
                  >
                    {processingPickup === booking.id ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <Text style={styles.pickupButtonText}>Aracı Teslim Ettim</Text>
                    )}
                  </TouchableOpacity>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderVehicle = ({ item }: { item: VehicleWithStats }) => (
    <View style={[styles.vehicleCard, { backgroundColor: colors.card }]}>
      <Image 
        source={{ uri: item.imageUrls[0] }} 
        style={styles.vehicleImage}
        resizeMode="cover"
      />
      <View style={styles.vehicleInfo}>
        <Text style={[styles.vehicleName, { color: colors.text }]}>
          {item.brand} {item.model}
        </Text>
        <Text style={[styles.vehiclePlate, { color: colors.textSecondary }]}>
          {item.vehiclePlate}
        </Text>
        <View style={styles.vehicleStatsContainer}>
          <View style={styles.statItem}>
            <Ionicons name="eye-outline" size={20} color={colors.textSecondary} />
            <Text style={[styles.statValue, { color: colors.text }]}>
              {item.totalViews}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Görüntülenme
            </Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="car-outline" size={20} color={colors.textSecondary} />
            <Text style={[styles.statValue, { color: colors.text }]}>
              {item.activeBookings || 0}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Aktif
            </Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="archive-outline" size={20} color={colors.textSecondary} />
            <Text style={[styles.statValue, { color: colors.text }]}>
              {item.archivedBookings || 0}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Arşiv
            </Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="time-outline" size={20} color={colors.textSecondary} />
            <Text style={[styles.statValue, { color: colors.text }]}>
              {item.pendingRequests || 0}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Bekleyen
            </Text>
          </View>
        </View>
        <View style={styles.cardActions}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.primary }]}
            onPress={() => setEditingVehicle(item)}
          >
            <Ionicons name="create-outline" size={20} color="white" />
            <Text style={styles.actionButtonText}>Düzenle</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.background }]}
            onPress={() => handleBookingsPress(item)}
          >
            <Text style={[styles.buttonText, { color: colors.text }]}>Rezervasyonlar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const handleReviewPress = (booking: Booking) => {
    console.log('Opening review modal for booking:', booking);
    setSelectedBooking(booking);
    setIsRenterModalVisible(true);
  };

  const renderBooking = ({ item }: { item: Booking }) => (
    <View style={[styles.bookingCard, { backgroundColor: colors.background }]}>
      <View style={styles.bookingHeader}>
        <Text style={[styles.bookingCode, { color: colors.text }]}>
          {item.bookingCode}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>
            {getStatusText(item.status)}
          </Text>
        </View>
      </View>
      <View style={styles.bookingInfo}>
        <Text style={[styles.bookingDates, { color: colors.text }]}>
          {formatDate(item.startDate)} - {formatDate(item.endDate)}
        </Text>
        <Text style={[styles.bookingPrice, { color: colors.primary }]}>
          ₺{Number(item.totalPrice).toFixed(2)}
        </Text>
      </View>
      {item.status === 'pending' && (
        <TouchableOpacity
          style={[styles.reviewButton, { backgroundColor: colors.primary }]}
          onPress={() => handleReviewPress(item)}
        >
          <Text style={styles.reviewButtonText}>Kiracıyı Gözden Geçir</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const renderContent = () => {
    if (!isAuthenticated) {
      return (
        <NotLoggedInView
          onLoginPress={() => setAuthVisible(true)}
          title="Araçlarınızı Yönetin"
          message="Araçlarınızı listelemek, rezervasyonları takip etmek ve kazançlarınızı görüntülemek için giriş yapın."
          icon="car-sport"
        />
      );
    }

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

    if (!vehicles || vehicles.length === 0) {
      return (
        <View style={[styles.emptyContainer, { backgroundColor: colors.card }]}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            Henüz araç eklemediniz.
          </Text>
          <TouchableOpacity 
            style={[styles.addFirstButton, { backgroundColor: colors.primary }]}
            onPress={() => setIsListVehicleModalVisible(true)}
          >
            <Text style={styles.addFirstButtonText}>İlk Aracınızı Ekleyin</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {renderStatsSection()}
        {renderActiveBookings()}
        <View style={styles.vehiclesSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Araçlarım
          </Text>
        </View>
        {vehicles.map((vehicle) => (
          <View key={vehicle.id} style={styles.vehicleCardWrapper}>
            {renderVehicle({ item: vehicle })}
          </View>
        ))}
      </ScrollView>
    );
  };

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
        return '#6B7280';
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar 
        barStyle={colors.background === '#111827' ? 'light-content' : 'dark-content'} 
        backgroundColor={colors.background} 
      />
      <View style={[styles.header, { backgroundColor: colors.background }]}>
        <View style={styles.headerSpacer} />
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Araçlarım
        </Text>
        <TouchableOpacity 
          style={styles.addButton} 
          onPress={() => setIsListVehicleModalVisible(true)}
        >
          <Ionicons name="add-circle-outline" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>
      {renderContent()}
      <ListVehicleModal
        visible={isListVehicleModalVisible}
        onClose={() => setIsListVehicleModalVisible(false)}
        onSuccess={handleListVehicleSuccess}
      />
      <BookingsModal
        visible={isBookingModalVisible}
        onClose={handleCloseBookingModal}
        vehicle={selectedVehicle}
        bookings={vehicleBookings}
      />
      {editingVehicle && (
        <View style={styles.modalOverlay}>
          <EditVehicleModal
            visible={!!editingVehicle}
            onClose={() => setEditingVehicle(null)}
            onSuccess={() => {
              setEditingVehicle(null);
              fetchData();
            }}
            vehicle={editingVehicle}
          />
        </View>
      )}
      <RenterReviewModal
        visible={isRenterModalVisible}
        onClose={() => {
          console.log('Closing review modal');
          setIsRenterModalVisible(false);
          setSelectedBooking(null);
        }}
        booking={selectedBooking}
      />
      <AuthModal
        visible={authVisible}
        onClose={() => setAuthVisible(false)}
        onSuccess={() => {
          setAuthVisible(false);
          fetchData();
        }}
      />
    </View>
  );
};

export default MyVehiclesScreen;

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
  headerSpacer: {
    position: 'absolute',
    width: 16,
    height: '100%',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    lineHeight: 32,
    textAlign: 'center',
  },
  addButton: {
    position: 'absolute',
    right: 16,
    top: 42,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
  },
  content: {
    flex: 1,
  },
  section: {
    gap: 16,
    paddingHorizontal: 16,
  },
  statsContainer: {
    gap: 16,
    marginBottom: 24,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  statsScrollContent: {
    gap: 12,
    paddingRight: 16,
  },
  statCard: {
    padding: 16,
    borderRadius: 12,
    width: 160,
    gap: 8,
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  statTitle: {
    fontSize: 14,
  },
  bookingsScrollContent: {
    gap: 12,
    paddingRight: 16,
  },
  bookingCard: {
    padding: 16,
    borderRadius: 12,
    width: 200,
    gap: 8,
  },
  bookingInfo: {
    gap: 4,
  },
  bookingVehicleName: {
    fontSize: 16,
    fontWeight: '600',
  },
  bookingDates: {
    fontSize: 14,
  },
  bookingPrice: {
    fontSize: 16,
    fontWeight: '600',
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
    gap: 16,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  addFirstButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addFirstButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  vehiclesSection: {
    marginTop: 24,
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  vehicleCardWrapper: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  vehicleCard: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  vehicleImage: {
    width: '100%',
    height: 200,
  },
  vehicleInfo: {
    padding: 16,
    gap: 8,
  },
  vehicleName: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  vehiclePlate: {
    fontSize: 14,
  },
  vehicleStatsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    gap: 8,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statLabel: {
    fontSize: 12,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  actionButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  keyboardAvoidingView: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    height: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 4,
  },
  bookingsList: {
    padding: 16,
    gap: 12,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bookingCode: {
    fontSize: 14,
    fontWeight: '500',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  reviewButton: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  reviewButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  pickupButton: {
    marginTop: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickupButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyBookingsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyBookingsText: {
    fontSize: 16,
    textAlign: 'center',
  },
}); 