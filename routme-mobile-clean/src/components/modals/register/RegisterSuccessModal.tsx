import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useToast } from '@contexts/ToastContext';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { useAuth } from '@contexts/AuthContext';
import { useTheme } from '@contexts/ThemeContext';

interface RegisterSuccessModalProps {
  onClose: () => void;
  onLogin: () => void;
  email: string;
}

export const RegisterSuccessModal: React.FC<RegisterSuccessModalProps> = ({
  onClose,
  onLogin,
  email,
}) => {
  const { showToast } = useToast();
  const { resendVerification } = useAuth();
  const { colors } = useTheme();
  const [resendStatus, setResendStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [resendMessage, setResendMessage] = useState('');

  const handleResend = async () => {
    setResendStatus('idle');
    setResendMessage('');

    try {
      await resendVerification(email);
      setResendStatus('success');
      setResendMessage('Doğrulama e-postası tekrar gönderildi.');
      showToast('Doğrulama e-postası tekrar gönderildi.', 'success');
    } catch (error) {
      setResendStatus('error');
      const message = error instanceof Error ? error.message : 'Tekrar gönderme sırasında bir hata oluştu.';
      setResendMessage(message);
      showToast(message, 'error');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Kayıt Başarılı!</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Hesabınız başarıyla oluşturuldu</Text>
      </View>

      <View style={styles.form}>
        <View style={styles.iconContainer}>
          <Ionicons name="checkmark-circle" size={64} color="#10B981" />
        </View>

        <Text style={[styles.message, { color: colors.textSecondary }]}>
          📩 E-posta adresinize bir doğrulama linki gönderildi. Lütfen kontrol ediniz.
        </Text>

        <Input
          label="E-posta"
          value={email}
          editable={false}
          leftIcon={<Ionicons name="mail-outline" size={20} color={colors.textSecondary} />}
        />

        <Button
          onPress={handleResend}
          disabled={resendStatus === 'success'}
          style={resendStatus === 'success' ? styles.resendButtonSuccess : styles.resendButton}
          variant={resendStatus === 'success' ? 'secondary' : 'primary'}
        >
          {resendStatus === 'success' ? '✓ Gönderildi' : '🔁 Linki tekrar gönder'}
        </Button>

        {resendMessage && (
          <Text
            style={[
              styles.resendMessage,
              resendStatus === 'success' ? styles.successMessage : styles.errorMessage,
            ]}
          >
            {resendMessage}
          </Text>
        )}

        <Button
          onPress={onLogin}
          style={styles.loginButton}
          variant="secondary"
        >
          Giriş sayfasına yönlendir
        </Button>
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
  iconContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  message: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 16,
  },
  resendButton: {
    marginTop: 8,
  },
  resendButtonSuccess: {
    backgroundColor: '#D1FAE5',
  },
  resendMessage: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
  },
  successMessage: {
    color: '#059669',
  },
  errorMessage: {
    color: '#DC2626',
  },
  loginButton: {
    marginTop: 16,
  },
}); 