import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@contexts/AuthContext';
import { useToast } from '@contexts/ToastContext';
import { useLoading } from '@contexts/LoadingContext';
import { Input } from '@components/ui/Input';
import { Button } from '@components/ui/Button';
import { useTheme } from '@contexts/ThemeContext';

interface ForgotPasswordModalProps {
  onClose: () => void;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({ onClose }) => {
  const { forgotPassword } = useAuth();
  const { showToast } = useToast();
  const { showLoading, hideLoading } = useLoading();
  const { colors } = useTheme();

  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateEmail = (value: string) => {
    if (!value) return 'Email is required';
    if (!/\S+@\S+\.\S+/.test(value)) return 'Invalid email address';
    return null;
  };

  const handleSubmit = async () => {
    const validationError = validateEmail(email);
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setIsSubmitting(true);
      showLoading('Sending reset link...');
      await forgotPassword(email);
      showToast('Reset link sent to your email.', 'success');
      onClose();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to send reset link.',
        'error'
      );
    } finally {
      setIsSubmitting(false);
      setEmail('');
      setError(null);
      hideLoading();
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Reset Password</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>We'll send you a link to reset it.</Text>
      </View>

      <View style={styles.form}>
        <Input
          label="Email"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            if (error) setError(null);
          }}
          placeholder="Enter your email"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          error={error || undefined}
          editable={!isSubmitting}
          leftIcon={<Ionicons name="mail-outline" size={20} color={colors.textSecondary} />}
        />

        <Button
          onPress={handleSubmit}
          disabled={isSubmitting}
          loading={isSubmitting}
          style={styles.submitButton}
          variant="primary"
        >
          Send Reset Link
        </Button>

        <TouchableOpacity
          onPress={onClose}
          disabled={isSubmitting}
          style={styles.backButton}
        >
          <Text style={[styles.backButtonText, { color: colors.primary }]}>Back to Sign In</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default ForgotPasswordModal;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    paddingTop: 8,
  },
  header: {
    marginBottom: 24,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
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
  backButton: {
    marginTop: 16,
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
});