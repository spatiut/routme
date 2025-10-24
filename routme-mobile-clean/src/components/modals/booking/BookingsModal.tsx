import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  FlatList,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@contexts/ThemeContext';
import { Booking, Vehicle } from '@/services/api/types';
import { RenterReviewModal } from './RenterReviewModal';

interface BookingsModalProps {
  visible: boolean;
  onClose: () => void;
  vehicle: Vehicle | null;
  bookings: Booking[];
}

export const BookingsModal: React.FC<BookingsModalProps> = ({
  visible,
  onClose,
  vehicle,
  bookings,
}) => {
  const { colors } = useTheme();
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isRenterModalVisible, setIsRenterModalVisible] = useState(false);

  const handleReviewPress = (booking: Booking) => {
    setSelectedBooking(booking);
    setIsRenterModalVisible(true);
  };

  const handleCloseReviewModal = () => {
    setIsRenterModalVisible(false);
    setSelectedBooking(null);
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

  const renderBooking = ({ item }: { item: Booking }) => (
    <View style={[styles.bookingCard, { backgroundColor: colors.card }]}>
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
          activeOpacity={0.7}
        >
          <Text style={styles.reviewButtonText}>Kiracıyı Gözden Geçir</Text>
        </TouchableOpacity>
      )}
    </View>
  );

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
            {vehicle?.brand} {vehicle?.model} Rezervasyonları
          </Text>
          <View style={styles.modalHeaderSpacer} />
        </View>

        <View style={styles.modalContent}>
          {!bookings || bookings.length === 0 ? (
            <View style={styles.emptyBookingsContainer}>
              <Text style={[styles.emptyBookingsText, { color: colors.textSecondary }]}>
                Bu araç için henüz rezervasyon bulunmuyor.
              </Text>
            </View>
          ) : (
            <FlatList
              data={bookings}
              renderItem={renderBooking}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.bookingsList}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <View style={styles.emptyBookingsContainer}>
                  <Text style={[styles.emptyBookingsText, { color: colors.textSecondary }]}>
                    Bu araç için henüz rezervasyon bulunmuyor.
                  </Text>
                </View>
              }
            />
          )}
        </View>
      </View>
      <RenterReviewModal
        visible={isRenterModalVisible}
        onClose={handleCloseReviewModal}
        booking={selectedBooking}
      />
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
  bookingsList: {
    padding: 16,
    paddingTop: 8,
    gap: 12,
  },
  bookingCard: {
    padding: 16,
    borderRadius: 12,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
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
  bookingInfo: {
    gap: 4,
  },
  bookingDates: {
    fontSize: 14,
  },
  bookingPrice: {
    fontSize: 16,
    fontWeight: '600',
  },
  reviewButton: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  reviewButtonText: {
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