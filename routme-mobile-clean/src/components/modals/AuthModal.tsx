import React, { useState, useCallback } from 'react';
import {
  Modal,
  StyleSheet,
  View,
  Platform,
  TouchableOpacity,
  Text,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@contexts/ThemeContext';
import { LoginModal } from './login/LoginModal';
import { RegisterMethodModal } from './register/RegisterMethodModal';
import { RegisterWithEmailModal } from './register/RegisterWithEmailModal';
import { RegisterWithPhoneModal } from './register/RegisterWithPhoneModal';
import { ForgotPasswordModal } from './login/ForgotPasswordModal';

// Types
type ScreenType =
  | 'select-method'
  | 'login'
  | 'register-method'
  | 'register-email'
  | 'register-phone'
  | 'forgot';

interface AuthModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ visible, onClose, onSuccess }) => {
  const { colors } = useTheme();
  const [screen, setScreen] = useState<ScreenType>('select-method');

  const handleSwitch = useCallback((target: ScreenType) => setScreen(target), []);

  const handleSuccess = useCallback(() => {
    onSuccess();
    onClose();
  }, [onSuccess, onClose]);

  const handleBack = useCallback(() => {
    if (screen === 'login') {
      setScreen('select-method');
    } else if (screen === 'register-method') {
      setScreen('select-method');
    } else if (screen === 'register-email' || screen === 'register-phone') {
      setScreen('register-method');
    } else if (screen === 'forgot') {
      setScreen('login');
    }
  }, [screen]);

  const renderContent = () => {
    switch (screen) {
      case 'select-method':
        return (
          <View style={styles.methodSelect}>
            <Text style={[styles.title, { color: colors.text }]}>Hoş Geldiniz</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Devam etmek için bir seçenek belirleyin</Text>
            <TouchableOpacity
              style={[styles.methodButton, styles.loginButton, { backgroundColor: colors.primary }]}
              onPress={() => handleSwitch('login')}
            >
              <Ionicons name="log-in-outline" size={24} color="white" style={styles.buttonIcon} />
              <Text style={styles.methodButtonText}>Giriş Yap</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.methodButton, styles.registerButton, { backgroundColor: '#10B981' }]}
              onPress={() => handleSwitch('register-method')}
            >
              <Ionicons name="person-add-outline" size={24} color="white" style={styles.buttonIcon} />
              <Text style={styles.methodButtonText}>Kayıt Ol</Text>
            </TouchableOpacity>
          </View>
        );

      case 'login':
        return (
          <LoginModal
            onClose={onClose}
            onRegisterPress={() => handleSwitch('register-method')}
            onForgotPasswordPress={() => handleSwitch('forgot')}
          />
        );

      case 'register-method':
        return (
          <RegisterMethodModal
            onBack={handleBack}
            onEmailPress={() => handleSwitch('register-email')}
            onPhonePress={() => handleSwitch('register-phone')}
            onClose={onClose}
          />
        );

      case 'register-email':
        return (
          <RegisterWithEmailModal
            onClose={onClose}
            onSuccess={handleSuccess}
            onBack={handleBack}
            onLogin={() => handleSwitch('login')}
          />
        );

      case 'register-phone':
        return (
          <RegisterWithPhoneModal
            onClose={onClose}
            onSuccess={handleSuccess}
            onBack={handleBack}
          />
        );

      case 'forgot':
        return (
          <ForgotPasswordModal
            onClose={handleBack}
          />
        );

      default:
        return null;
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
          {screen !== 'select-method' && (
            <TouchableOpacity 
              onPress={handleBack}
              style={styles.modalBackButton}
            >
              <Ionicons name="arrow-back" size={24} color={colors.text} />
            </TouchableOpacity>
          )}
          <Text style={[styles.modalTitle, { color: colors.text }]}>
            {screen === 'select-method' && 'Hoş Geldiniz'}
            {screen === 'login' && 'Giriş Yap'}
            {screen === 'register-method' && 'Kayıt Ol'}
            {screen === 'register-email' && 'Email ile Kayıt'}
            {screen === 'register-phone' && 'Telefon ile Kayıt'}
            {screen === 'forgot' && 'Şifremi Unuttum'}
          </Text>
          <TouchableOpacity 
            onPress={onClose}
            style={styles.modalCloseButton}
          >
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.modalContent}>
          {renderContent()}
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
  modalBackButton: {
    padding: 4,
    marginRight: 8,
  },
  modalCloseButton: {
    padding: 4,
    marginLeft: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
  },
  modalContent: {
    flex: 1,
    padding: 16,
    paddingTop: 8,
  },
  methodSelect: {
    gap: 16,
    alignItems: 'center',
    marginTop: 32,
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 24,
    textAlign: 'center',
  },
  methodButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    width: '100%',
    marginBottom: 12,
  },
  loginButton: {
    // backgroundColor will be set dynamically
  },
  registerButton: {
    // backgroundColor will be set dynamically
  },
  methodButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  buttonIcon: {
    marginRight: 8,
  },
});