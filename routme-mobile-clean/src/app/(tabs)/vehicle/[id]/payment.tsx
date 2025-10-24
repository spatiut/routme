import React, { useState } from 'react';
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
import { useToast } from '@contexts/ToastContext';
import { useRouter, useLocalSearchParams } from 'expo-router';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { bookingService } from '@/lib/serviceInstances';

type PaymentMethod = 'CARD' | 'CASH';

export default function BookingPaymentScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { showToast } = useToast();
  const { id, insuranceOption, pickupLocation, dropoffLocation, startDate, endDate, startTime, endTime, subtotal, tax, insurance, total } = useLocalSearchParams<{
    id: string;
    insuranceOption: string;
    pickupLocation: string;
    dropoffLocation: string;
    startDate: string;
    endDate: string;
    startTime: string;
    endTime: string;
    subtotal: string;
    tax: string;
    insurance: string;
    total: string;
  }>();

  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CARD');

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
        Ödeme
      </Text>
      <View style={styles.headerSpacer} />
    </View>
  );

  const handlePayment = async () => {
    setLoading(true);
    try {
      const bookingData = {
        vehicleId: Number(id),
        startDate,
        endDate,
        startTime,
        endTime,
        insuranceOption: insuranceOption as 'basic' | 'extended' | 'full',
        pickupLocation,
        dropoffLocation: pickupLocation,
        notes: '',
      };

      console.log('Received params:', { id, insuranceOption, pickupLocation, startDate, endDate, startTime, endTime });
      console.log('Sending booking data:', bookingData);

      const response = await bookingService.createBooking(bookingData);

      showToast('Rezervasyon başarıyla oluşturuldu!', 'success');
      router.push({
        pathname: '/(tabs)/vehicle/[id]/success' as any,
        params: { 
          id,
          bookingCode: response.id 
        }
      });
    } catch (error) {
      showToast('Rezervasyon oluşturulurken bir hata oluştu.', 'error');
      console.error('Payment error:', error);
    } finally {
      setLoading(false);
    }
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
        {/* Booking Summary */}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Rezervasyon Özeti
          </Text>
          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={20} color={colors.text} />
            <Text style={[styles.infoText, { color: colors.text }]}>
              {pickupLocation}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="shield-checkmark-outline" size={20} color={colors.text} />
            <Text style={[styles.infoText, { color: colors.text }]}>
              {insuranceOption === 'basic' ? 'Temel' : 
               insuranceOption === 'extended' ? 'Genişletilmiş' : 
               'Tam Kapsamlı'} Sigorta
            </Text>
          </View>
        </View>

        {/* Price Summary */}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Fiyat Detayı
          </Text>
          <View style={styles.priceRow}>
            <Text style={[styles.priceLabel, { color: colors.textSecondary }]}>
              Alt Toplam
            </Text>
            <Text style={[styles.priceValue, { color: colors.text }]}>
              ₺{subtotal}
            </Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={[styles.priceLabel, { color: colors.textSecondary }]}>
              KDV (%18)
            </Text>
            <Text style={[styles.priceValue, { color: colors.text }]}>
              ₺{tax}
            </Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={[styles.priceLabel, { color: colors.textSecondary }]}>
              Sigorta
            </Text>
            <Text style={[styles.priceValue, { color: colors.text }]}>
              ₺{insurance}
            </Text>
          </View>
          <View style={[styles.priceRow, styles.totalRow]}>
            <Text style={[styles.totalLabel, { color: colors.text }]}>
              Toplam
            </Text>
            <Text style={[styles.totalValue, { color: colors.primary }]}>
              ₺{total}
            </Text>
          </View>
        </View>

        {/* Payment Method Selection */}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Ödeme Yöntemi
          </Text>
          <View style={styles.paymentOptions}>
            <TouchableOpacity
              style={[
                styles.paymentOption,
                { 
                  backgroundColor: paymentMethod === 'CARD' 
                    ? colors.primary 
                    : colors.background 
                }
              ]}
              onPress={() => setPaymentMethod('CARD')}
            >
              <Ionicons 
                name="card-outline" 
                size={24} 
                color={paymentMethod === 'CARD' ? 'white' : colors.text} 
              />
              <Text 
                style={[
                  styles.paymentOptionText,
                  { 
                    color: paymentMethod === 'CARD' 
                      ? 'white' 
                      : colors.text 
                  }
                ]}
              >
                Kredi Kartı
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.paymentOption,
                { 
                  backgroundColor: paymentMethod === 'CASH' 
                    ? colors.primary 
                    : colors.background 
                }
              ]}
              onPress={() => setPaymentMethod('CASH')}
            >
              <Ionicons 
                name="cash-outline" 
                size={24} 
                color={paymentMethod === 'CASH' ? 'white' : colors.text} 
              />
              <Text 
                style={[
                  styles.paymentOptionText,
                  { 
                    color: paymentMethod === 'CASH' 
                      ? 'white' 
                      : colors.text 
                  }
                ]}
              >
                Nakit
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Footer with Payment Button */}
      <View style={[styles.footer, { backgroundColor: colors.card }]}>
        <TouchableOpacity 
          style={[
            styles.paymentButton, 
            { 
              backgroundColor: colors.primary,
              opacity: loading ? 0.7 : 1 
            }
          ]}
          onPress={handlePayment}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.paymentButtonText}>
              Ödemeyi Tamamla
            </Text>
          )}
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
    top: 40,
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
  paymentOptions: {
    gap: 8,
  },
  paymentOption: {
    padding: 16,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  paymentOptionText: {
    fontSize: 16,
    fontWeight: '500',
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