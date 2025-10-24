import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Platform,
  StatusBar,
  TouchableOpacity,
  Text,
  ActivityIndicator,
} from 'react-native';
import { useTheme } from '@contexts/ThemeContext';
import { useRouter, useLocalSearchParams } from 'expo-router';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { vehicleService } from '@/lib/serviceInstances';
import { Vehicle } from '@/services/api/types';
import { useSearch } from '@contexts/SearchContext';
import { formatDateToTurkeyTimezone } from '@/utils/timezone';

const INSURANCE_PRICES = {
  basic: 120,
  extended: 180,
  full: 250,
};

type InsuranceOption = 'basic' | 'extended' | 'full' | null;

export default function BookingStartScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { filters } = useSearch();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [insuranceOption, setInsuranceOption] = useState<InsuranceOption>('basic');
  const [pickupLocation, setPickupLocation] = useState('');
  const [pricePerDay, setPricePerDay] = useState(0);
  const [dayCount, setDayCount] = useState(1);

  useEffect(() => {
    const fetchVehicle = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await vehicleService.getVehicleById(Number(id));
        setVehicle(response);
        setPickupLocation(response.formattedAddress || '');
        setPricePerDay(response.pricePerDay);
      } catch (err) {
        setError('Failed to fetch vehicle details. Please try again.');
        console.error('Error fetching vehicle:', err);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchVehicle();
    }
  }, [id]);

  // Calculate day count from selected dates
  useEffect(() => {
    if (filters.pickupDate && filters.dropoffDate) {
      const start = new Date(filters.pickupDate);
      const end = new Date(filters.dropoffDate);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      setDayCount(Math.max(diffDays, 1)); // minimum 1 day
    }
  }, [filters.pickupDate, filters.dropoffDate]);

  // If theme is not ready yet, show loading
  if (!theme) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  const { colors } = theme;

  const renderHeader = () => (
    <View style={[styles.header, { backgroundColor: colors.background }]}>
      <TouchableOpacity 
        style={styles.backButton} 
        onPress={() => router.back()}
      >
        <Ionicons name="arrow-back" size={24} color={colors.text} />
      </TouchableOpacity>
      <Text style={[styles.headerTitle, { color: colors.text }]}>
        Kiralama Özeti
      </Text>
      <View style={styles.headerSpacer} />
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
            {error || 'Vehicle not found'}
          </Text>
        </View>
      </View>
    );
  }

  const subtotal = pricePerDay * dayCount;
  const tax = subtotal * 0.18;
  const insurance = insuranceOption ? INSURANCE_PRICES[insuranceOption] : 0;
  const total = subtotal + tax + insurance;

  const handleSubmit = () => {
    if (!insuranceOption) {
      // Show error toast
      return;
    }

    // Use actual dates from search context with Türkiye timezone formatting
    const startDate = filters.pickupDate ? formatDateToTurkeyTimezone(filters.pickupDate) : formatDateToTurkeyTimezone(new Date());
    const endDate = filters.dropoffDate ? formatDateToTurkeyTimezone(filters.dropoffDate) : formatDateToTurkeyTimezone(new Date(Date.now() + 24 * 60 * 60 * 1000));
    const startTime = filters.pickupTime || '10:00';
    const endTime = filters.dropoffTime || '10:00';

    console.log('Booking dates - Original:', {
      pickupDate: filters.pickupDate,
      dropoffDate: filters.dropoffDate
    });
    console.log('Booking dates - Formatted for Türkiye timezone:', {
      startDate,
      endDate,
      startTime,
      endTime
    });

    const bookingData = {
      vehicleId: id,
      startDate: startDate,
      endDate: endDate,
      startTime: startTime,
      endTime: endTime,
      pickupLocation: filters.location || 'İstanbul, Türkiye',
      dropoffLocation: filters.location || 'İstanbul, Türkiye',
      insuranceOption: insuranceOption,
      totalPrice: total,
    };

    console.log('Submitting booking with data:', bookingData);
    router.push({
      pathname: '/(tabs)/vehicle/[id]/payment' as any,
      params: { id, ...bookingData }
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar 
        barStyle={colors.background === '#111827' ? 'light-content' : 'dark-content'} 
        backgroundColor={colors.background} 
      />
      {renderHeader()}
      <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Rental Summary */}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Kiralama Detayları
          </Text>
          <View style={styles.infoRow}>
            <Ionicons name="calendar-outline" size={20} color={colors.text} />
            <Text style={[styles.infoText, { color: colors.text }]}>
              {dayCount} gün
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={20} color={colors.text} />
            <Text style={[styles.infoText, { color: colors.text }]}>
              {pickupLocation}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="cash-outline" size={20} color={colors.text} />
            <Text style={[styles.infoText, { color: colors.text }]}>
              ₺{pricePerDay}/gün
            </Text>
          </View>
        </View>

        {/* Insurance Options */}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Sigorta Seçenekleri
          </Text>
          <View style={styles.insuranceOptions}>
            {[
              { label: 'Temel', value: 'basic' },
              { label: 'Genişletilmiş', value: 'extended' },
              { label: 'Tam Kapsamlı', value: 'full' },
            ].map((option) => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.insuranceOption,
                  { 
                    backgroundColor: insuranceOption === option.value 
                      ? colors.primary 
                      : colors.background 
                  }
                ]}
                onPress={() => setInsuranceOption(option.value as InsuranceOption)}
              >
                <Text 
                  style={[
                    styles.insuranceOptionText,
                    { 
                      color: insuranceOption === option.value 
                        ? 'white' 
                        : colors.text 
                    }
                  ]}
                >
                  {option.label}
                </Text>
                <Text 
                  style={[
                    styles.insurancePrice,
                    { 
                      color: insuranceOption === option.value 
                        ? 'white' 
                        : colors.textSecondary 
                    }
                  ]}
                >
                  ₺{INSURANCE_PRICES[option.value as keyof typeof INSURANCE_PRICES]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Price Summary */}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Fiyat Özeti
          </Text>
          <View style={styles.priceRow}>
            <Text style={[styles.priceLabel, { color: colors.textSecondary }]}>
              Alt Toplam
            </Text>
            <Text style={[styles.priceValue, { color: colors.text }]}>
              ₺{subtotal.toFixed(2)}
            </Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={[styles.priceLabel, { color: colors.textSecondary }]}>
              KDV (%18)
            </Text>
            <Text style={[styles.priceValue, { color: colors.text }]}>
              ₺{tax.toFixed(2)}
            </Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={[styles.priceLabel, { color: colors.textSecondary }]}>
              Sigorta
            </Text>
            <Text style={[styles.priceValue, { color: colors.text }]}>
              ₺{insurance.toFixed(2)}
            </Text>
          </View>
          <View style={[styles.priceRow, styles.totalRow]}>
            <Text style={[styles.totalLabel, { color: colors.text }]}>
              Toplam
            </Text>
            <Text style={[styles.totalValue, { color: colors.primary }]}>
              ₺{total.toFixed(2)}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Footer with Payment Button */}
      <View style={[styles.footer, { backgroundColor: colors.card }]}>
        <TouchableOpacity 
          style={[styles.paymentButton, { backgroundColor: colors.primary }]}
          onPress={handleSubmit}
        >
          <Text style={styles.paymentButtonText}>
            Ödeme Sayfasına Geç
          </Text>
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
    top: 42,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
  },
  headerSpacer: {
    position: 'absolute',
    right: 16,
    width: 16,
    height: '100%',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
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
  section: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 16,
  },
  insuranceOptions: {
    gap: 8,
  },
  insuranceOption: {
    padding: 16,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  insuranceOptionText: {
    fontSize: 16,
    fontWeight: '500',
  },
  insurancePrice: {
    fontSize: 14,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  priceLabel: {
    fontSize: 14,
  },
  priceValue: {
    fontSize: 14,
  },
  totalRow: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '600',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    paddingBottom: Platform.OS === 'ios' ? 34 : 16,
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
  paymentButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
}); 