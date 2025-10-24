import React, { useState, useEffect, useCallback } from 'react';
import {
  Modal,
  StyleSheet,
  View,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  TouchableOpacity,
  Text,
  Animated,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LoginModal } from './LoginModal';
import { RegisterMethodModal } from './register/RegisterMethodModal';
import { RegisterWithEmailModal } from './register/RegisterWithEmailModal';
import { RegisterWithPhoneModal } from './register/RegisterWithPhoneModal';
import ForgotPasswordModal from './ForgotPasswordModal';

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

// Constants
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MODAL_WIDTH = Math.min(SCREEN_WIDTH * 0.9, 400);

export const AuthModal: React.FC<AuthModalProps> = ({ visible, onClose, onSuccess }) => {
  const [screen, setScreen] = useState<ScreenType>('select-method');
  const [fadeAnim] = useState(new Animated.Value(0));

  // Reset screen when modal becomes visible
  useEffect(() => {
    if (visible) {
      setScreen('select-method');
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, fadeAnim]);

  const handleSwitch = useCallback((target: ScreenType) => setScreen(target), []);

  const handleSuccess = useCallback(() => {
    onSuccess();
    onClose();
  }, [onSuccess, onClose]);

  const handleBackdropPress = useCallback(() => {
    Keyboard.dismiss();
    onClose();
  }, [onClose]);

  const renderContent = () => {
    switch (screen) {
      case 'select-method':
        return (
          <View style={styles.methodSelect}>
            <Text style={styles.title}>Hoş Geldiniz</Text>
            <Text style={styles.subtitle}>Devam etmek için bir seçenek belirleyin</Text>
            <TouchableOpacity
              style={[styles.methodButton, styles.loginButton]}
              onPress={() => handleSwitch('login')}
            >
              <Ionicons name="log-in-outline" size={24} color="white" style={styles.buttonIcon} />
              <Text style={styles.methodButtonText}>Giriş Yap</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.methodButton, styles.registerButton]}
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
            onBack={() => handleSwitch('login')}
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
            onBack={() => handleSwitch('register-method')}
          />
        );

      case 'register-phone':
        return (
          <RegisterWithPhoneModal
            onClose={onClose}
            onSuccess={handleSuccess}
            onBack={() => handleSwitch('register-method')}
          />
        );

      case 'forgot':
        return (
          <ForgotPasswordModal
            onClose={() => handleSwitch('login')}

          />
        );

      default:
        return null;
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <TouchableWithoutFeedback onPress={handleBackdropPress}>
        <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalContainer}
          >
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
              <Animated.View style={[styles.modalContent, { opacity: fadeAnim }]}>
                {renderContent()}
              </Animated.View>
            </TouchableWithoutFeedback>
          </KeyboardAvoidingView>
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '100%',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    padding: 24,
    borderRadius: 16,
    width: MODAL_WIDTH,
    elevation: 5,
    position: 'relative',
  },
  closeButton: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 10,
    zIndex: 10,
    padding: 8,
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
    color: '#1F2937',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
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
    backgroundColor: '#4F46E5',
  },
  registerButton: {
    backgroundColor: '#10B981',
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