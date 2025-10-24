import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Platform,
  StatusBar,
  TouchableOpacity,
  Text,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useTheme } from '@contexts/ThemeContext';
import { useRouter, useLocalSearchParams } from 'expo-router';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { vehicleService, authService } from '@/lib/serviceInstances';
import { Vehicle } from '@/services/api/types';
import { useToast } from '@contexts/ToastContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function VehicleDetailsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { showToast } = useToast();
  const [isFavorite, setIsFavorite] = useState(false);

  useEffect(() => {
    const fetchVehicle = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await vehicleService.getVehicleById(Number(id));
        console.log('Vehicle response:', response); // Debug log
        setVehicle(response);
      } catch (err) {
        setError('Failed to fetch vehicle details. Please try again.');
        console.error('Error fetching vehicle:', err);
      } finally {
        setLoading(false);
      }
    };

    const checkFavorite = async () => {
      try {
        const response = await authService.getFavorites();
        setIsFavorite(response?.some(v => v.id === vehicle?.id) || false);
      } catch (error) {
        console.error('Error checking favorite status:', error);
      }
    };

    if (id) {
      fetchVehicle();
      checkFavorite();
    }
  }, [id]);

  // If theme is not ready yet, show loading
  if (!theme) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  const { colors } = theme;

  const handleFavorite = async () => {
    if (!vehicle) return;
    
    try {
      if (isFavorite) {
        await authService.removeFavorite(vehicle.id);
        setIsFavorite(false);
        showToast('Araç favorilerden kaldırıldı', 'success');
      } else {
        await authService.addFavorite(vehicle.id);
        setIsFavorite(true);
        showToast('Araç favorilere eklendi', 'success');
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
      showToast('İşlem sırasında bir hata oluştu', 'error');
    }
  };

  const renderHeader = () => (
    <View style={[styles.header, { paddingTop: insets.top }]}>
      <TouchableOpacity 
        style={[styles.backButton, { backgroundColor: 'rgba(0, 0, 0, 0.5)' }]}
        onPress={() => router.back()}
      >
        <Ionicons name="arrow-back" size={24} color="white" />
      </TouchableOpacity>
      <TouchableOpacity 
        style={[styles.favoriteButton, { backgroundColor: 'rgba(0, 0, 0, 0.5)' }]}
        onPress={handleFavorite}
      >
        <Ionicons 
          name={isFavorite ? "heart" : "heart-outline"} 
          size={24} 
          color={isFavorite ? "#FF3B30" : "white"} 
        />
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {renderHeader()}
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  if (error || !vehicle) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {renderHeader()}
        <View style={styles.errorContainer}>
          <Text style={[styles.errorText, { color: colors.textSecondary }]}>
            {error || 'Araç bulunamadı'}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar 
        barStyle="light-content"
        backgroundColor="transparent"
        translucent
      />
      {renderHeader()}
      <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.imageContainer}>
          <Image 
            source={{ uri: vehicle.imageUrls[0] }} 
            style={styles.image}
            resizeMode="cover"
          />
        </View>
        <View style={styles.details}>
          <Text style={[styles.name, { color: colors.text }]}>
            {vehicle.brand} {vehicle.model}
          </Text>
          <Text style={[styles.price, { color: colors.primary }]}>
            ₺{vehicle.pricePerDay}/gün
          </Text>
          <View style={styles.infoRow}>
            <View style={styles.infoItem}>
              <Ionicons name="car-outline" size={20} color={colors.text} />
              <Text style={[styles.infoText, { color: colors.text }]}>
                {vehicle.gearType}
              </Text>
            </View>
            <View style={styles.infoItem}>
              <Ionicons name="people-outline" size={20} color={colors.text} />
              <Text style={[styles.infoText, { color: colors.text }]}>
                {vehicle.seatCount} koltuk
              </Text>
            </View>
          </View>
          {vehicle.description && (
            <View style={[styles.section, { backgroundColor: colors.card }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Açıklama
              </Text>
              <Text style={[styles.description, { color: colors.textSecondary }]}>
                {vehicle.description}
              </Text>
            </View>
          )}
          {vehicle.features && vehicle.features.length > 0 && (
            <View style={[styles.section, { backgroundColor: colors.card }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Özellikler
              </Text>
              <View style={styles.features}>
                {vehicle.features.map((feature, index) => (
                  <View 
                    key={index} 
                    style={[styles.featureItem, { backgroundColor: colors.background }]}
                  >
                    <Text style={[styles.featureText, { color: colors.text }]}>
                      {feature}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}
          {vehicle.host && (
            <View style={[styles.section, { backgroundColor: colors.card }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Araç Sahibi
              </Text>
              <View style={styles.hostInfo}>
                <Image 
                  source={{ uri: vehicle.host.profilePhotoUrl || 'https://via.placeholder.com/50' }} 
                  style={styles.hostImage}
                />
                <View style={styles.hostDetails}>
                  <Text style={[styles.hostName, { color: colors.text }]}>
                    {vehicle.host.hostName}
                  </Text>
                  {vehicle.averageRating && (
                    <View style={styles.ratingContainer}>
                      <Ionicons name="star" size={16} color="#FFC107" />
                      <Text style={[styles.ratingText, { color: colors.textSecondary }]}>
                        {vehicle.averageRating} ({vehicle.reviewCount} değerlendirme)
                      </Text>
                    </View>
                  )}
                </View>
              </View>
              <TouchableOpacity 
                style={[styles.contactButton, { backgroundColor: colors.primary }]}
                onPress={() => {
                  if (vehicle.userId) {
                    router.push(`/(tabs)/vehicle/${id}/chat?userId=${vehicle.userId}` as any);
                  }
                }}
              >
                <Ionicons name="chatbubble-outline" size={20} color="white" />
                <Text style={styles.contactButtonText}>Mesaj Gönder</Text>
              </TouchableOpacity>
            </View>
          )}
          {vehicle.formattedAddress && (
            <View style={[styles.section, { backgroundColor: colors.card }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Konum
              </Text>
              <View style={styles.locationInfo}>
                <Ionicons name="location-outline" size={24} color={colors.primary} />
                <Text style={[styles.locationText, { color: colors.textSecondary }]}>
                  {vehicle.formattedAddress}
                </Text>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
      <View style={[styles.footer, { 
        backgroundColor: colors.card,
        paddingBottom: insets.bottom + 16
      }]}>
        <TouchableOpacity 
          style={[styles.bookButton, { backgroundColor: colors.primary }]}
          onPress={() => router.push(`/(tabs)/vehicle/${id}/book` as any)}
        >
          <Text style={styles.bookButtonText}>Rezervasyon Yap</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    zIndex: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  favoriteButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
  },
  imageContainer: {
    width: '100%',
    height: 300,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  details: {
    padding: 16,
    gap: 16,
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  price: {
    fontSize: 20,
    fontWeight: '600',
  },
  infoRow: {
    flexDirection: 'row',
    gap: 16,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    fontSize: 16,
  },
  section: {
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
  },
  features: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  featureItem: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  featureText: {
    fontSize: 14,
  },
  hostInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hostImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  hostDetails: {
    flex: 1,
    gap: 4,
  },
  hostName: {
    fontSize: 16,
    fontWeight: '600',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: 14,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  contactButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  locationText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 5,
  },
  bookButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
}); 