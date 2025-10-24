import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@contexts/AuthContext';
import { useToast } from '@contexts/ToastContext';
import { useLoading } from '@contexts/LoadingContext';
import { Input } from '@components/ui/Input';
import { Button } from '@components/ui/Button';
import { RegisterRequest } from '@services/api/types';
import { RegisterSuccessModal } from './RegisterSuccessModal';
import Checkbox from '@components/ui/Checkbox';
import { useTheme } from '@contexts/ThemeContext';

interface RegisterWithEmailModalProps {
  onClose: () => void;
  onSuccess: () => void;
  onBack: () => void;
  onLogin: () => void;
}

interface RegisterForm extends RegisterRequest {
  confirmPassword: string;
  isPolicyAccepted: boolean;
}

interface FormErrors {
  email?: string;
  firstName?: string;
  lastName?: string;
  password?: string;
  confirmPassword?: string;
  isPolicyAccepted?: string;
}

export const RegisterWithEmailModal: React.FC<RegisterWithEmailModalProps> = ({
  onClose,
  onSuccess,
  onBack,
  onLogin,
}) => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const { showLoading, hideLoading } = useLoading();
  const { colors } = useTheme();

  const [form, setForm] = useState<RegisterForm>({
    email: '',
    firstName: '',
    lastName: '',
    password: '',
    confirmPassword: '',
    isPolicyAccepted: false,
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const validate = useCallback((): boolean => {
    const errs: FormErrors = {};
    if (!form.email) errs.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Invalid email';

    if (!form.firstName) errs.firstName = 'First name is required';
    if (!form.lastName) errs.lastName = 'Last name is required';

    if (!form.password) errs.password = 'Password is required';
    else if (form.password.length < 6) errs.password = 'Minimum 6 characters';

    if (!form.confirmPassword) errs.confirmPassword = 'Please confirm your password';
    else if (form.password !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match';

    if (!form.isPolicyAccepted) {
      errs.isPolicyAccepted = 'You must accept the terms and conditions';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  }, [form]);

  const handleChange = useCallback((field: keyof RegisterForm, value: string | boolean) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (field in errors) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  }, [errors]);

  const handleSubmit = async () => {
    if (!validate()) return;

    try {
      setIsSubmitting(true);
      showLoading('Creating account...');
      const { confirmPassword, ...registerData } = form;
      const result = await register(registerData);
      
      // If registration was successful but email is not verified
      if (result?.user && !result.user.isVerified) {
        showToast('Please check your email to verify your account.', 'info');
        setShowSuccessModal(true);
        return;
      }

      showToast('Account created successfully!', 'success');
      setShowSuccessModal(true);
    } catch (error) {
      const errorMessage = error instanceof Error 
        ? error.message 
        : 'Registration failed. Please check your connection and try again.';
      
      showToast(errorMessage, 'error');
      setShowSuccessModal(false);
    } finally {
      setIsSubmitting(false);
      hideLoading();
    }
  };

  if (showSuccessModal) {
    return (
      <RegisterSuccessModal
        onClose={onClose}
        onLogin={onLogin}
        email={form.email}
      />
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Email ile Kayıt</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Hesap bilgilerinizi girin</Text>
      </View>

      <View style={styles.form}>
        <View style={styles.nameContainer}>
          <View style={styles.nameInput}>
            <Input
              label="Ad"
              value={form.firstName}
              onChangeText={(text) => handleChange('firstName', text)}
              placeholder="Adınızı girin"
              autoCapitalize="words"
              autoComplete="given-name"
              error={errors.firstName}
              editable={!isSubmitting}
              leftIcon={<Ionicons name="person-outline" size={20} color={colors.textSecondary} />}
            />
          </View>
          <View style={styles.nameInput}>
            <Input
              label="Soyad"
              value={form.lastName}
              onChangeText={(text) => handleChange('lastName', text)}
              placeholder="Soyadınızı girin"
              autoCapitalize="words"
              autoComplete="family-name"
              error={errors.lastName}
              editable={!isSubmitting}
              leftIcon={<Ionicons name="person-outline" size={20} color={colors.textSecondary} />}
            />
          </View>
        </View>

        <Input
          label="Email"
          value={form.email}
          onChangeText={(text) => handleChange('email', text)}
          placeholder="Email adresinizi girin"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          error={errors.email}
          editable={!isSubmitting}
          leftIcon={<Ionicons name="mail-outline" size={20} color={colors.textSecondary} />}
        />

        <Input
          label="Şifre"
          value={form.password}
          onChangeText={(text) => handleChange('password', text)}
          placeholder="Şifre oluşturun"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="password-new"
          error={errors.password}
          editable={!isSubmitting}
          leftIcon={<Ionicons name="lock-closed-outline" size={20} color={colors.textSecondary} />}
        />

        <Input
          label="Şifre Tekrar"
          value={form.confirmPassword}
          onChangeText={(text) => handleChange('confirmPassword', text)}
          placeholder="Şifrenizi tekrar girin"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="password-new"
          error={errors.confirmPassword}
          editable={!isSubmitting}
          leftIcon={<Ionicons name="lock-closed-outline" size={20} color={colors.textSecondary} />}
        />

        <View style={styles.policyContainer}>
          <Checkbox
            value={form.isPolicyAccepted}
            onValueChange={(value: boolean) => handleChange('isPolicyAccepted', value)}
            error={errors.isPolicyAccepted}
          />
          <Text style={[styles.policyText, { color: colors.textSecondary }]}>
            {'Kullanım Şartları ve '}
            <Text style={[styles.policyLink, { color: colors.primary }]} onPress={() => {}}>
              Gizlilik Politikası
            </Text>
            {'nı kabul ediyorum'}
          </Text>
        </View>

        <Button
          onPress={handleSubmit}
          disabled={isSubmitting}
          loading={isSubmitting}
          style={styles.submitButton}
          variant="primary"
        >
          Hesap Oluştur
        </Button>

        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={20} color={colors.primary} style={styles.backIcon} />
          <Text style={[styles.backButtonText, { color: colors.primary }]}>Geri</Text>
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
  nameContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  nameInput: {
    flex: 1,
  },
  policyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  policyText: {
    flex: 1,
    fontSize: 14,
  },
  policyLink: {
    textDecorationLine: 'underline',
  },
  submitButton: {
    marginTop: 8,
  },
  backButton: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    marginRight: 8,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
});