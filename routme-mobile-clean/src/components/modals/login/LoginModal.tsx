import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '@contexts/AuthContext';
import { useToast } from '@contexts/ToastContext';
import { useLoading } from '@contexts/LoadingContext';
import { Input } from '@components/ui/Input';
import { Button } from '@components/ui/Button';
import { LoginRequest } from '@services/api/types';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@contexts/ThemeContext';
import { logger } from '@services/logger';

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
  const { colors } = useTheme();

  const [form, setForm] = useState<LoginRequest>({ email: '', password: '' });
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    console.log('🧪 handleSubmit called with:', form);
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

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Welcome Back</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Sign in to continue</Text>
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
          leftIcon={<Ionicons name="mail-outline" size={20} color={colors.textSecondary} />}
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
          leftIcon={<Ionicons name="lock-closed-outline" size={20} color={colors.textSecondary} />}
        />

        <TouchableOpacity
          onPress={onForgotPasswordPress}
          disabled={isSubmitting}
          style={styles.forgotPasswordButton}
        >
          <Text style={[styles.forgotPasswordText, { color: colors.primary }]}>Forgot Password?</Text>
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
          <Text style={[styles.registerButtonText, { color: colors.textSecondary }]}>
            Don't have an account?{' '}
            <Text style={[styles.registerButtonTextBold, { color: colors.primary }]}>Sign Up</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    paddingTop: 8,
  },
  header: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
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
    fontSize: 14,
    fontWeight: '500',
  },
  registerButton: {
    marginTop: 16,
    alignItems: 'center',
  },
  registerButtonText: {
    fontSize: 14,
  },
  registerButtonTextBold: {
    fontWeight: '600',
  },
});