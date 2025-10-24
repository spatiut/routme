import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  Animated,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@contexts/AuthContext';
import { useToast } from '@contexts/ToastContext';
import { useLoading } from '@contexts/LoadingContext';
import { Input } from '@components/ui/Input';
import { Button } from '@components/ui/Button';
import { RegisterRequest } from '@services/api/types';

// Constants
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MODAL_WIDTH = Math.min(SCREEN_WIDTH * 0.9, 400);

interface RegisterWithPhoneModalProps {
  onClose: () => void;
  onSuccess: () => void;
  onBack: () => void;
}

export const RegisterWithPhoneModal: React.FC<RegisterWithPhoneModalProps> = ({
  onClose,
  onSuccess,
  onBack,
}) => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const { showLoading, hideLoading } = useLoading();

  const [form, setForm] = useState<RegisterRequest & { confirmPassword: string }>({
    email: '',
    firstName: '',
    lastName: '',
    phone: '',
    password: '',
    confirmPassword: '',
    isPolicyAccepted: false,
  });

  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const validate = useCallback((): boolean => {
    const errs: Partial<Record<keyof typeof form, string>> = {};
    if (!form.email) {
      errs.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(form.email)) {
      errs.email = 'Invalid email';
    }

    if (!form.firstName) {
      errs.firstName = 'First name is required';
    }

    if (!form.lastName) {
      errs.lastName = 'Last name is required';
    }

    if (!form.phone) {
      errs.phone = 'Phone number is required';
    } else if (!/^\+?[\d\s-]{10,}$/.test(form.phone)) {
      errs.phone = 'Invalid phone number';
    }

    if (!form.password) {
      errs.password = 'Password is required';
    } else if (form.password.length < 6) {
      errs.password = 'Minimum 6 characters';
    }

    if (!form.confirmPassword) {
      errs.confirmPassword = 'Please confirm your password';
    } else if (form.password !== form.confirmPassword) {
      errs.confirmPassword = 'Passwords do not match';
    }

    if (!form.isPolicyAccepted) {
      errs.isPolicyAccepted = 'You must accept the terms and conditions';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  }, [form]);

  const handleChange = useCallback((field: keyof typeof form, value: string | boolean) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  }, [errors]);

  const handleBack = useCallback(() => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      onBack();
    });
  }, [fadeAnim, onBack]);

  const handleSubmit = async () => {
    if (!validate()) return;

    try {
      setIsSubmitting(true);
      showLoading('Creating account...');
      const { confirmPassword, ...registerData } = form;
      await register(registerData);
      showToast('Account created successfully!', 'success');
      onSuccess();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Registration failed',
        'error'
      );
    } finally {
      setIsSubmitting(false);
      hideLoading();
    }
  };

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
              label="First Name"
              value={form.firstName}
              onChangeText={(text) => handleChange('firstName', text)}
              placeholder="Enter your first name"
              autoCapitalize="words"
              autoComplete="name-given"
              error={errors.firstName}
              editable={!isSubmitting}
              leftIcon={<Ionicons name="person-outline" size={20} color="#6B7280" />}
            />

            <Input
              label="Last Name"
              value={form.lastName}
              onChangeText={(text) => handleChange('lastName', text)}
              placeholder="Enter your last name"
              autoCapitalize="words"
              autoComplete="name-family"
              error={errors.lastName}
              editable={!isSubmitting}
              leftIcon={<Ionicons name="person-outline" size={20} color="#6B7280" />}
            />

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
              label="Phone Number"
              value={form.phone}
              onChangeText={(text) => handleChange('phone', text)}
              placeholder="Enter your phone number"
              keyboardType="phone-pad"
              autoComplete="tel"
              error={errors.phone}
              editable={!isSubmitting}
              leftIcon={<Ionicons name="phone-portrait-outline" size={20} color="#6B7280" />}
            />

            <Input
              label="Password"
              value={form.password}
              onChangeText={(text) => handleChange('password', text)}
              placeholder="Create a password"
              secureTextEntry
              autoCapitalize="none"
              autoComplete="password-new"
              error={errors.password}
              editable={!isSubmitting}
              leftIcon={<Ionicons name="lock-closed-outline" size={20} color="#6B7280" />}
            />

            <Input
              label="Confirm Password"
              value={form.confirmPassword}
              onChangeText={(text) => handleChange('confirmPassword', text)}
              placeholder="Confirm your password"
              secureTextEntry
              autoCapitalize="none"
              autoComplete="password-new"
              error={errors.confirmPassword}
              editable={!isSubmitting}
              leftIcon={<Ionicons name="lock-closed-outline" size={20} color="#6B7280" />}
            />

            <TouchableOpacity
              style={styles.policyContainer}
              onPress={() => handleChange('isPolicyAccepted', !form.isPolicyAccepted)}
              disabled={isSubmitting}
            >
              <View style={[styles.checkbox, form.isPolicyAccepted && styles.checkboxChecked]}>
                {form.isPolicyAccepted && (
                  <Ionicons name="checkmark" size={16} color="white" />
                )}
              </View>
              <Text style={styles.policyText}>
                I accept the{' '}
                <Text style={styles.policyLink}>Terms and Conditions</Text>
              </Text>
            </TouchableOpacity>
            {errors.isPolicyAccepted && (
              <Text style={styles.errorText}>{errors.isPolicyAccepted}</Text>
            )}

            <Button
              onPress={handleSubmit}
              disabled={isSubmitting}
              loading={isSubmitting}
              style={styles.submitButton}
              variant="primary"
            >
              Create Account
            </Button>

            <TouchableOpacity onPress={handleBack} style={styles.backButton}>
              <Ionicons name="arrow-back" size={20} color="#4F46E5" style={styles.backIcon} />
              <Text style={styles.backButtonText}>Back</Text>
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
    bottom: 0,
    right: 0,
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
  backButton: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    marginRight: 8,
  },
  backButtonText: {
    color: '#4F46E5',
    fontSize: 14,
    fontWeight: '500',
  },
  policyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 16,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  checkboxChecked: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  policyText: {
    fontSize: 14,
    color: '#6B7280',
    flexShrink: 1,
  },
  policyLink: {
    color: '#4F46E5',
    textDecorationLine: 'underline',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: -8,
    marginBottom: 16,
  },
}); 