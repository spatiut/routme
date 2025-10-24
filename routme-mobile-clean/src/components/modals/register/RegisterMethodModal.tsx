import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@components/ui/Button';
import { useTheme } from '@contexts/ThemeContext';

interface RegisterMethodModalProps {
  onBack: () => void;
  onEmailPress: () => void;
  onPhonePress: () => void;
  onClose: () => void;
}

export const RegisterMethodModal: React.FC<RegisterMethodModalProps> = ({
  onBack,
  onEmailPress,
  onPhonePress,
  onClose,
}) => {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Kayıt Ol</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Hesap oluşturmak için bir yöntem seçin</Text>
      </View>

      <View style={styles.form}>
        <Button
          onPress={onEmailPress}
          style={styles.button}
          variant="outline"
          leftIcon={<Ionicons name="mail-outline" size={24} color={colors.primary} />}
        >
          Email ile Devam Et
        </Button>

        <Button
          onPress={onPhonePress}
          style={styles.button}
          variant="outline"
          leftIcon={<Ionicons name="phone-portrait-outline" size={24} color={colors.primary} />}
        >
          Telefon ile Devam Et
        </Button>

        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={20} color={colors.primary} style={styles.backIcon} />
          <Text style={[styles.backButtonText, { color: colors.primary }]}>Giriş Yap</Text>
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
  button: {
    marginTop: 8,
    height: 48,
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
    fontSize: 14,
    fontWeight: '500',
  },
});