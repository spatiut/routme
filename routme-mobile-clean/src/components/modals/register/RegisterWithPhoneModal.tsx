import React, { useState, useRef, useEffect } from 'react';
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
import Checkbox from '@components/ui/Checkbox';

// Constants
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const MODAL_WIDTH = SCREEN_WIDTH;
const MODAL_HEIGHT = SCREEN_HEIGHT * 0.8;

interface RegisterWithPhoneModalProps {
  onClose: () => void;
  onSuccess: () => void;
  onBack: () => void;
}

interface RegisterForm extends RegisterRequest {
  confirmPassword: string;
  firstName: string;
  lastName: string;
  isPolicyAccepted: boolean;
}

interface FormErrors {
  email?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
  isPolicyAccepted?: string;
}

export const RegisterWithPhoneModal: React.FC<RegisterWithPhoneModalProps> = ({
  onClose,
  onSuccess,
  onBack,
}) => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const { showLoading, hideLoading } = useLoading();

  const [form, setForm] = useState<RegisterForm>({
    email: '',
    firstName: '',
    lastName: '',
    phone: '',
    password: '',
    confirmPassword: '',
    isPolicyAccepted: false,
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let animationTimeout: ReturnType<typeof setTimeout> | undefined;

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

    return () => {
      if (animationTimeout) {
        clearTimeout(animationTimeout);
      }
    };
  }, []);

  const validate = () => {
    const errs: FormErrors = {};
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
  };

  const handleChange = (field: keyof RegisterForm, value: string | boolean) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (field in errors) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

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

  const handleBack = () => {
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
      // Call onBack after animation completes
      onBack();
    });
  };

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
    <View style={styles.container}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <Animated.View 
          style={[
            styles.content,
            {
              opacity: fadeAnim,
              transform: [{
                translateY: slideAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [600, 0]
                })
              }]
            }
          ]}
        >
        <View style={styles.header}>
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>Sign in to continue</Text>

            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

          <View style={styles.form}>
            <View style={styles.nameContainer}>
              <View style={styles.nameInput}>
                <Input
                  label="First Name"
                  value={form.firstName}
                  onChangeText={(text) => handleChange('firstName', text)}
                  placeholder="Enter first name"
                  autoCapitalize="words"
                  autoComplete="given-name"
                  error={errors.firstName}
                  editable={!isSubmitting}
                  leftIcon={<Ionicons name="person-outline" size={20} color="#6B7280" />}
                />
              </View>
              <View style={styles.nameInput}>
            <Input
                  label="Last Name"
                  value={form.lastName}
                  onChangeText={(text) => handleChange('lastName', text)}
                  placeholder="Enter last name"
              autoCapitalize="words"
                  autoComplete="family-name"
                  error={errors.lastName}
              editable={!isSubmitting}
              leftIcon={<Ionicons name="person-outline" size={20} color="#6B7280" />}
            />
              </View>
            </View>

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

            <View style={styles.policyContainer}>
              <Checkbox
                value={form.isPolicyAccepted}
                onValueChange={(value: boolean) => handleChange('isPolicyAccepted', value)}
                error={errors.isPolicyAccepted}
              />
              <Text style={styles.policyText}>
                I accept the{' '}
                <Text style={styles.policyLink} onPress={() => {}}>
                  Terms and Conditions
                </Text>
                {' '}and{' '}
                <Text style={styles.policyLink} onPress={() => {}}>
                  Privacy Policy
                </Text>
              </Text>
            </View>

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
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
  },
  content: {
    backgroundColor: 'white',
    padding: 24,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    width: MODAL_WIDTH,
    height: MODAL_HEIGHT,
    elevation: 5,
    position: 'relative',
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
  nameContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  nameInput: {
    flex: 1,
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
    gap: 8,
  },
  policyText: {
    flex: 1,
    fontSize: 14,
    color: '#4B5563',
  },
  policyLink: {
    color: '#4F46E5',
    textDecorationLine: 'underline',
  },
}); 