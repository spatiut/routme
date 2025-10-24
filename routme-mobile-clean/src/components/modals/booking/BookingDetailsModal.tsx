import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Image,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@contexts/ThemeContext';
import { Booking } from '@/services/api/types';
import Constants from 'expo-constants';

interface BookingDetailsModalProps {
  visible: boolean;
  onClose: () => void;
  booking: Booking | null;
}

export const BookingDetailsModal: React.FC<BookingDetailsModalProps> = ({
  visible,
  onClose,
  booking,
}) => {
  const { colors } = useTheme();

  if (!booking) return null;

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const formatTime = (time: string) => {
    return time.substring(0, 5);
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
        return colors.textSecondary;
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

  const getStatusExplanation = (booking: Booking) => {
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

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
        <View style={[styles.modalHeader, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
          <TouchableOpacity 
            onPress={onClose}
            style={styles.modalCloseButton}
          >
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.modalTitle, { color: colors.text }]}>
            Rezervasyon Detayları
          </Text>
          <View style={styles.modalHeaderSpacer} />
        </View>

        <View style={styles.modalContent}>
          <ScrollView style={styles.modalBody}>
            {/* Status Section */}
            <View style={styles.modalSection}>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(booking.status) }]}>
                <Text style={styles.statusText}>
                  {getStatusText(booking.status)}
                </Text>
              </View>
              <Text style={[styles.statusExplanation, { color: colors.textSecondary }]}>
                {getStatusExplanation(booking)}
              </Text>
            </View>

            {/* Vehicle Info */}
            <View style={styles.modalSection}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Araç Bilgileri
              </Text>
              <View style={styles.infoRow}>
                <Ionicons name="car-outline" size={20} color={colors.textSecondary} />
                <Text style={[styles.infoText, { color: colors.text }]}>
                  {booking.vehicleBrand} {booking.vehicleModel}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Ionicons name="card-outline" size={20} color={colors.textSecondary} />
                <Text style={[styles.infoText, { color: colors.text }]}>
                  {booking.vehiclePlate}
                </Text>
              </View>
            </View>

            {/* Booking Info */}
            <View style={styles.modalSection}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Rezervasyon Bilgileri
              </Text>
              <View style={styles.infoRow}>
                <Ionicons name="document-text-outline" size={20} color={colors.textSecondary} />
                <Text style={[styles.infoText, { color: colors.text }]}>
                  {booking.bookingCode}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
                <Text style={[styles.infoText, { color: colors.text }]}>
                  {formatDate(booking.startDate)} - {formatDate(booking.endDate)}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Ionicons name="time-outline" size={20} color={colors.textSecondary} />
                <Text style={[styles.infoText, { color: colors.text }]}>
                  {formatTime(booking.startTime)} - {formatTime(booking.endTime)}
                </Text>
              </View>
            </View>

            {/* Location Info */}
            <View style={styles.modalSection}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Konum Bilgileri
              </Text>
              <View style={styles.infoRow}>
                <Ionicons name="location-outline" size={20} color={colors.textSecondary} />
                <Text style={[styles.infoText, { color: colors.text }]}>
                  {booking.pickupLocation}
                </Text>
              </View>
            </View>

            {/* Host Info */}
            <View style={styles.modalSection}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Ev Sahibi Bilgileri
              </Text>
              <View style={styles.hostInfo}>
                {booking.hostProfilePhotoUrl ? (
                  <Image
                    source={{ uri: booking.hostProfilePhotoUrl }}
                    style={styles.hostImage}
                  />
                ) : (
                  <View style={[styles.hostImage, { backgroundColor: colors.background }]}>
                    <Ionicons name="person-outline" size={24} color={colors.textSecondary} />
                  </View>
                )}
                <Text style={[styles.hostName, { color: colors.text }]}>
                  {booking.hostFullName}
                </Text>
              </View>
            </View>

            {/* Insurance Info */}
            {booking.isInsured && (
              <View style={styles.modalSection}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Sigorta Bilgileri
                </Text>
                <View style={styles.infoRow}>
                  <Ionicons name="shield-checkmark-outline" size={20} color={colors.textSecondary} />
                  <Text style={[styles.infoText, { color: colors.text }]}>
                    {booking.insuranceProvider}
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Ionicons name="document-text-outline" size={20} color={colors.textSecondary} />
                  <Text style={[styles.infoText, { color: colors.text }]}>
                    {booking.insurancePolicyId}
                  </Text>
                </View>
              </View>
            )}

            {/* Price Info */}
            <View style={[styles.modalSection, styles.priceSection]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Ödeme Bilgileri
              </Text>
              <View style={styles.priceRow}>
                <Text style={[styles.priceLabel, { color: colors.textSecondary }]}>
                  Toplam Tutar
                </Text>
                <Text style={[styles.priceValue, { color: colors.primary }]}>
                  ₺{Number(booking.totalPrice).toFixed(2)}
                </Text>
              </View>
              <View style={styles.paymentStatus}>
                <Ionicons 
                  name={booking.isPaid ? "checkmark-circle" : "time"} 
                  size={20} 
                  color={booking.isPaid ? '#10B981' : colors.textSecondary} 
                />
                <Text style={[
                  styles.paymentStatusText,
                  { color: booking.isPaid ? '#10B981' : colors.textSecondary }
                ]}>
                  {booking.isPaid ? 'Ödeme Tamamlandı' : 'Ödeme Bekleniyor'}
                </Text>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    paddingTop: Platform.OS === 'ios' ? 18 : 16,
  },
  modalCloseButton: {
    padding: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
  },
  modalHeaderSpacer: {
    width: 40,
  },
  modalContent: {
    flex: 1,
  },
  modalBody: {
    padding: 16,
    paddingTop: 8,
  },
  modalSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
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
    fontSize: 14,
    flex: 1,
  },
  hostInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hostImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hostName: {
    fontSize: 16,
    fontWeight: '500',
  },
  priceSection: {
    backgroundColor: 'rgba(0,0,0,0.02)',
    padding: 16,
    borderRadius: 12,
    marginTop: 8,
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
    fontSize: 18,
    fontWeight: '600',
  },
  paymentStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paymentStatusText: {
    fontSize: 14,
    fontWeight: '500',
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 8,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  statusExplanation: {
    fontSize: 14,
    lineHeight: 20,
  },
}); 