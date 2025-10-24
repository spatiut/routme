import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  TouchableOpacity,
  Animated,
  Dimensions,
} from 'react-native';
import { useAuth } from '@contexts/AuthContext';
import { useToast } from '@contexts/ToastContext';
import { useLoading } from '@contexts/LoadingContext';
import { Input } from '@components/ui/Input';
import { Button } from '@components/ui/Button';
import { LoginRequest } from '@services/api/types';
import { Ionicons } from '@expo/vector-icons';
import { logger } from '../services/logger';

// Constants
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MODAL_WIDTH = Math.min(SCREEN_WIDTH * 0.9, 400);

interface LoginModalProps {
  onClose: () => void;
  onRegisterPress: () => void;
  onForgotPasswordPress: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  onClose,
  onRegisterPress,
  onForgotPasswordPress,
}) => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const { showLoading, hideLoading } = useLoading();

  const [form, setForm] = useState<LoginRequest>({ email: '', password: '' });
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));

  const validate = useCallback((): boolean => {
    const errs: typeof errors = {};
    if (!form.email) {
      errs.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(form.email)) {
      errs.email = 'Invalid email';
    }
    if (!form.password) {
      errs.password = 'Password is required';
    } else if (form.password.length < 6) {
      errs.password = 'Minimum 6 characters';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  }, [form]);

  const resetForm = useCallback(() => {
    setForm({ email: '', password: '' });
    setErrors({});
  }, []);

  const handleSubmit = async () => {
    console.log('🧪 handleSubmit called with:', form); // ← ekle bunu
    if (!validate()) return;

    try {
      setIsSubmitting(true);
      showLoading('Signing in...');
      logger.info('Login attempt', { email: form.email });
      await login(form);
      logger.success('Login successful');
      showToast('Signed in successfully!', 'success');
      resetForm();
      onClose();
    } catch (error) {
      logger.error('Login failed', error instanceof Error ? error : new Error(String(error)), { email: form.email });
      showToast(
        error instanceof Error ? error.message : 'Login failed',
        'error'
      );
    } finally {
      setIsSubmitting(false);
      hideLoading();
    }
  };

  const handleChange = useCallback((field: keyof LoginRequest, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  }, [errors]);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    console.log('🧪 Auth login fn:', typeof login);
  }, []);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <View style={styles.header}>
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>Sign in to continue</Text>

          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

          <View style={styles.form}>
            <Input
              label="Email"
              value={form.email}
              onChangeText={(text) => handleChange('email', text)}
              placeholder="Enter your email"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              error={errors.email}
              editable={!isSubmitting}
              leftIcon={<Ionicons name="mail-outline" size={20} color="#6B7280" />}
            />

            <Input
              label="Password"
              value={form.password}
              onChangeText={(text) => handleChange('password', text)}
              placeholder="Enter your password"
              secureTextEntry
              autoCapitalize="none"
              autoComplete="password"
              error={errors.password}
              editable={!isSubmitting}
              leftIcon={<Ionicons name="lock-closed-outline" size={20} color="#6B7280" />}
            />

            <TouchableOpacity
              onPress={onForgotPasswordPress}
              disabled={isSubmitting}
              style={styles.forgotPasswordButton}
            >
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>

            <Button
              onPress={() => {
                console.log('🧪 Login button pressed');
                handleSubmit();
              }}
              disabled={isSubmitting}
              loading={isSubmitting}
              style={styles.submitButton}
              variant="primary"
            >
              Sign In
            </Button>

            <TouchableOpacity
              onPress={onRegisterPress}
              disabled={isSubmitting}
              style={styles.registerButton}
            >
              <Text style={styles.registerButtonText}>
                Don't have an account?{' '}
                <Text style={styles.registerButtonTextBold}>Sign Up</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
  },
  content: {
    borderRadius: 16,
    padding: 20,
    width: MODAL_WIDTH,
    elevation: 5,
  },
  header: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    position: 'relative',
  },
  
  closeButton: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 10,
    padding: 8,
    zIndex: 10,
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
    textAlign: 'center',
  },
  form: {
    gap: 16,
  },
  submitButton: {
    marginTop: 8,
  },
  forgotPasswordButton: {
    alignSelf: 'flex-end',
    marginTop: -8,
  },
  forgotPasswordText: {
    color: '#4F46E5',
    fontSize: 14,
    fontWeight: '500',
  },
  registerButton: {
    marginTop: 16,
    alignItems: 'center',
  },
  registerButtonText: {
    color: '#6B7280',
    fontSize: 14,
  },
  registerButtonTextBold: {
    color: '#4F46E5',
    fontWeight: '600',
  },
});