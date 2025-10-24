import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Image,
  ScrollView,
  Platform,
  KeyboardAvoidingView,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@contexts/ThemeContext';
import { Booking } from '@/services/api/types';
import { bookingService } from '@/lib/serviceInstances';
import { useToast } from '@contexts/ToastContext';

interface RenterReviewModalProps {
  visible: boolean;
  onClose: () => void;
  booking: Booking | null;
}

export const RenterReviewModal: React.FC<RenterReviewModalProps> = ({
  visible,
  onClose,
  booking,
}) => {
  const { colors } = useTheme();
  const { showToast } = useToast();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let animationTimeout: ReturnType<typeof setTimeout>;

    if (visible) {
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
  }, [visible]);

  const handleClose = () => {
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
      onClose();
    });
  };

  if (!booking) return null;

  const handleApprove = async () => {
    try {
      await bookingService.approveBooking(booking.id);
      showToast('Rezervasyon onaylandı', 'success');
      handleClose();
    } catch (error) {
      console.error('Error approving booking:', error);
      showToast('Rezervasyon onaylanırken bir hata oluştu', 'error');
    }
  };

  const handleReject = async () => {
    try {
      await bookingService.rejectBooking(booking.id, 'Rezervasyon talebi reddedildi');
      showToast('Rezervasyon reddedildi', 'success');
      handleClose();
    } catch (error) {
      console.error('Error rejecting booking:', error);
      showToast('Rezervasyon reddedilirken bir hata oluştu', 'error');
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent={true}
      onRequestClose={handleClose}
    >
      <Animated.View 
        style={[
          styles.modalContainer,
          {
            opacity: fadeAnim,
          }
        ]}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardAvoidingView}
        >
          <Animated.View 
            style={[
              styles.modalContent,
              { 
                backgroundColor: colors.background,
                transform: [{
                  translateY: slideAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [600, 0]
                  })
                }]
              }
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Kiracı Bilgileri
              </Text>
              <TouchableOpacity
                onPress={handleClose}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {/* Renter Info */}
              <View style={styles.modalSection}>
                <View style={styles.renterInfo}>
                  <View style={[styles.renterImage, { backgroundColor: colors.background }]}>
                    <Ionicons name="person-outline" size={24} color={colors.textSecondary} />
                  </View>
                  <Text style={[styles.renterName, { color: colors.text }]}>
                    {booking.userId}
                  </Text>
                  <Text style={[styles.renterContact, { color: colors.textSecondary }]}>
                    Rezervasyon Kodu: {booking.bookingCode}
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
                    {new Date(booking.startDate).toLocaleDateString('tr-TR')} - {new Date(booking.endDate).toLocaleDateString('tr-TR')}
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Ionicons name="time-outline" size={20} color={colors.textSecondary} />
                  <Text style={[styles.infoText, { color: colors.text }]}>
                    {booking.startTime.substring(0, 5)} - {booking.endTime.substring(0, 5)}
                  </Text>
                </View>
              </View>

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

              {/* Action Buttons */}
              <View style={styles.actionButtons}>
                <TouchableOpacity
                  style={[styles.rejectButton, { backgroundColor: '#EF4444' }]}
                  onPress={handleReject}
                >
                  <Text style={styles.buttonText}>Reddet</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.approveButton, { backgroundColor: '#10B981' }]}
                  onPress={handleApprove}
                >
                  <Text style={styles.buttonText}>Onayla</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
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
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  closeButton: {
    padding: 8,
  },
  modalBody: {
    padding: 16,
  },
  modalSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  renterInfo: {
    alignItems: 'center',
    gap: 8,
  },
  renterImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  renterName: {
    fontSize: 18,
    fontWeight: '600',
  },
  renterContact: {
    fontSize: 14,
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
  priceSection: {
    backgroundColor: 'rgba(0,0,0,0.02)',
    padding: 16,
    borderRadius: 12,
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
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  rejectButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  approveButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
}); 