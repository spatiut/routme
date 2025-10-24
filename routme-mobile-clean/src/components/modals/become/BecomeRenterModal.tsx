import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@contexts/ThemeContext';
import { useAuth } from '@contexts/AuthContext';
import { Button } from '@components/ui/Button';
import { PhoneForm, AddressForm, LicenseForm, SelfieForm } from '../renter-forms';
import { logger } from '@services/logger';
import { userProfileService, FormStatus } from '@services/api/userProfileService';

type Step = 'phone' | 'address' | 'license' | 'photo';

export const BecomeRenterModal = ({ visible, onClose }: { visible: boolean; onClose: () => void }) => {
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

    if (!formStatus.phone) setActiveStep('phone');
    else if (!formStatus.address) setActiveStep('address');
    else if (formStatus.licenseStatus !== 'approved') setActiveStep('license');
    else if (!formStatus.renterProfilePhoto) setActiveStep('photo');
  }, [formStatus]);

  const isComplete = formStatus?.phone && 
    formStatus?.address && 
    formStatus?.licenseStatus === 'approved' &&
    formStatus?.renterProfilePhoto;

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
      case 'license':
        return (
          <LicenseForm 
            locked={formStatus?.licenseStatus === 'approved'}
            pending={formStatus?.licenseStatus === 'pending'}
            onSuccess={fetchFormStatus}
          />
        );
      case 'photo':
        return (
          <SelfieForm 
            locked={formStatus?.renterProfilePhoto || false}
            pending={formStatus?.licenseStatus === 'pending'}
            onSuccess={fetchFormStatus}
          />
        );
    }
  };

  const renderProgress = () => {
    const steps = [
      { key: 'phone', label: 'Telefon', icon: 'call-outline' },
      { key: 'address', label: 'Adres', icon: 'location-outline' },
      { key: 'license', label: 'Ehliyet', icon: 'card-outline' },
      { key: 'photo', label: 'Profil Fotoğrafı', icon: 'camera-outline' },
    ];

    return (
      <View style={styles.progressContainer}>
        {steps.map((step, index) => {
          const isActive = step.key === activeStep;
          const isCompleted = step.key === 'phone' ? formStatus?.phone :
            step.key === 'address' ? formStatus?.address :
            step.key === 'license' ? formStatus?.licenseStatus === 'approved' :
            formStatus?.renterProfilePhoto;
          const isPending = step.key === 'license' ? formStatus?.licenseStatus === 'pending' : false;

          return (
            <React.Fragment key={step.key}>
              <View style={styles.progressStep}>
                <View style={[
                  styles.progressIcon,
                  { 
                    backgroundColor: isCompleted ? '#34C759' : 
                      isActive ? colors.primary : colors.card,
                    borderColor: isActive ? colors.primary : colors.border
                  }
                ]}>
                  <Ionicons 
                    name={step.icon as any} 
                    size={20} 
                    color={isCompleted ? 'white' : isActive ? colors.primary : colors.textSecondary} 
                  />
                </View>
                <Text style={[
                  styles.progressLabel,
                  { color: isActive ? colors.text : colors.textSecondary }
                ]}>
                  {step.label}
                </Text>
                {isPending && (
                  <View style={[styles.pendingBadge, { minWidth: 80 }]}>
                    <Text style={styles.pendingText}>İnceleniyor</Text>
                  </View>
                )}
              </View>
              {index < steps.length - 1 && (
                <View style={[
                  styles.progressLine,
                  { 
                    backgroundColor: isCompleted ? '#34C759' : colors.border
                  }
                ]} />
              )}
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
            Kiracı Ol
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
                  İlk arabanızı kiralamaya sadece 4 adım uzaklıktasınız!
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