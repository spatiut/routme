import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@contexts/ThemeContext';
import { useAuth } from '@contexts/AuthContext';
import { Button } from '@components/ui/Button';
import { PhoneForm, AddressForm, IDForm, HostProfileForm, PaymentForm } from '../renter-forms';
import { logger } from '@services/logger';
import { userProfileService, FormStatus } from '@services/api/userProfileService';

type Step = 'phone' | 'address' | 'id' | 'photo' | 'payment';

export const BecomeHostModal = ({ visible, onClose }: { visible: boolean; onClose: () => void }) => {
  const { colors } = useTheme();
  const { user, getCurrentUser } = useAuth();
  const [activeStep, setActiveStep] = useState<Step>('phone');
  const [formStatus, setFormStatus] = useState<FormStatus | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchFormStatus = async () => {
    try {
      setLoading(true);
      const data = await userProfileService.getFormStatus();
      setFormStatus(data);
    } catch (error) {
      logger.error('Failed to fetch form status', error as Error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (visible) {
      fetchFormStatus();
    }
  }, [visible]);

  useEffect(() => {
    if (!formStatus) return;

    // If user is already a renter, they might have completed some steps
    if (!formStatus.phone) setActiveStep('phone');
    else if (!formStatus.address) setActiveStep('address');
    else if (formStatus.identityStatus !== 'approved') setActiveStep('id');
    else if (!formStatus.hostProfilePhoto) setActiveStep('photo');
    else if (!formStatus.bankInfo) setActiveStep('payment');
  }, [formStatus]);

  const isComplete = formStatus?.phone && 
    formStatus?.address && 
    formStatus?.identityStatus === 'approved' &&
    formStatus?.hostProfilePhoto &&
    formStatus?.bankInfo;

  const renderStep = () => {
    switch (activeStep) {
      case 'phone':
        return (
          <PhoneForm 
            locked={formStatus?.phone || false}
            onSuccess={fetchFormStatus}
          />
        );
      case 'address':
        return (
          <AddressForm 
            locked={formStatus?.address || false}
            onSuccess={fetchFormStatus}
          />
        );
      case 'id':
        return (
          <IDForm 
            locked={formStatus?.identityStatus === 'approved'}
            pending={formStatus?.identityStatus === 'pending'}
            onSuccess={fetchFormStatus}
          />
        );
      case 'photo':
        return (
          <HostProfileForm 
            locked={formStatus?.hostProfilePhoto || false}
            onSuccess={fetchFormStatus}
          />
        );
      case 'payment':
        return (
          <PaymentForm 
            locked={formStatus?.bankInfo || false}
            onSuccess={fetchFormStatus}
          />
        );
    }
  };

  const renderProgress = () => {
    const steps = [
      { key: 'phone', label: 'Telefon', icon: 'call-outline' },
      { key: 'address', label: 'Adres', icon: 'location-outline' },
      { key: 'id', label: 'Kimlik', icon: 'card-outline' },
      { key: 'photo', label: 'Profil Fotoğrafı', icon: 'camera-outline' },
      { key: 'payment', label: 'Ödeme', icon: 'wallet-outline' },
    ];

    return (
      <View style={styles.progressContainer}>
        {steps.map((step, index) => {
          const isActive = step.key === activeStep;
          const isCompleted = step.key === 'phone' ? formStatus?.phone :
            step.key === 'address' ? formStatus?.address :
            step.key === 'id' ? formStatus?.identityStatus === 'approved' :
            step.key === 'photo' ? formStatus?.hostProfilePhoto :
            formStatus?.bankInfo;
          const isPending = step.key === 'id' ? formStatus?.identityStatus === 'pending' : false;

          return (
            <React.Fragment key={step.key}>
              {index > 0 && (
                <View 
                  style={[
                    styles.progressLine,
                    { 
                      backgroundColor: isCompleted ? '#34C759' : colors.border,
                    }
                  ]} 
                />
              )}
              <View style={styles.progressStep}>
                <View
                  style={[
                    styles.progressIcon,
                    {
                      borderColor: isActive ? '#007AFF' :
                        isCompleted ? '#34C759' :
                        colors.border,
                      backgroundColor: isActive ? '#007AFF' :
                        isCompleted ? '#34C759' :
                        colors.card,
                    },
                  ]}
                >
                  <Ionicons
                    name={step.icon as any}
                    size={20}
                    color={isActive || isCompleted ? 'white' : colors.textSecondary}
                  />
                </View>
                <Text
                  style={[
                    styles.progressLabel,
                    {
                      color: isActive ? '#007AFF' :
                        isCompleted ? '#34C759' :
                        colors.textSecondary,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {step.label}
                </Text>
                {isPending && (
                  <View style={styles.pendingBadge}>
                    <Text style={styles.pendingText}>İnceleniyor</Text>
                  </View>
                )}
              </View>
            </React.Fragment>
          );
        })}
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { backgroundColor: colors.card }]}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.text }]}>
            Ev Sahibi Ol
          </Text>
        </View>

        <ScrollView style={styles.content}>
          {isComplete ? (
            <View style={[styles.completeContainer, { backgroundColor: colors.card }]}>
              <View style={styles.completeIcon}>
                <Ionicons name="checkmark-circle" size={48} color="#34C759" />
              </View>
              <Text style={[styles.completeTitle, { color: colors.text }]}>
                🎉 Tebrikler!
              </Text>
              <Text style={[styles.completeText, { color: colors.textSecondary }]}>
                Başvurunuz başarıyla tamamlandı. Artık araç kiralayabilirsiniz.
              </Text>
            </View>
          ) : (
            <>
              <View style={[styles.infoContainer, { backgroundColor: colors.card }]}>
                <Text style={[styles.infoTitle, { color: colors.text }]}>
                  İlk aracınızı kiralamaya sadece 5 adım uzaklıktasınız!
                </Text>
                <Text style={[styles.infoText, { color: colors.textSecondary }]}>
                  Güvenli, kolay ve hızlı başvuru süreciyle dakikalar içinde RoutMe'e katılabilirsiniz.
                </Text>
              </View>

              {renderProgress()}

              <View style={[styles.formContainer, { backgroundColor: colors.card }]}>
                {renderStep()}
              </View>
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  closeButton: {
    padding: 8,
    marginRight: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  infoContainer: {
    margin: 16,
    padding: 16,
    borderRadius: 8,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 20,
  },
  progressContainer: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressStep: {
    alignItems: 'center',
    flex: 1,
    minWidth: 60,
  },
  progressIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  progressLabel: {
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
    width: '100%',
  },
  progressLine: {
    flex: 1,
    height: 2,
    marginHorizontal: 8,
  },
  pendingBadge: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 4,
    minWidth: 80,
  },
  pendingText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '500',
  },
  formContainer: {
    margin: 16,
    padding: 16,
    borderRadius: 8,
  },
  completeContainer: {
    margin: 16,
    padding: 24,
    borderRadius: 8,
    alignItems: 'center',
  },
  completeIcon: {
    marginBottom: 16,
  },
  completeTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  completeText: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
}); 