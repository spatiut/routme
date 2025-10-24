import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { useTheme } from '@contexts/ThemeContext';
import { Button } from '@components/ui/Button';
import { logger } from '@services/logger';
import { userProfileService } from '@services/api/userProfileService';

type Props = {
  locked: boolean;
  onSuccess: () => void;
};

export const PaymentForm = ({ locked, onSuccess }: Props) => {
  const { colors } = useTheme();
  const [loading, setLoading] = useState(false);
  const [bankAccountName, setBankAccountName] = useState('');
  const [bankAccountIban, setBankAccountIban] = useState('');

  const handleSubmit = async () => {
    if (!bankAccountName.trim() || !bankAccountIban.trim()) {
      // Show error
      return;
    }

    setLoading(true);
    try {
      await userProfileService.updatePayment({
        bankAccountName: bankAccountName.trim(),
        bankAccountIban: bankAccountIban.trim(),
      });
      onSuccess();
    } catch (error: unknown) {
      logger.error('Failed to update payment info', error instanceof Error ? error : new Error(String(error)));
      // Show error
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>
        Banka Bilgileri
      </Text>
      <Text style={[styles.description, { color: colors.textSecondary }]}>
        Ödemelerinizi alabilmek için banka hesap bilgilerinizi girin.
      </Text>

      <View style={styles.formContainer}>
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: colors.text }]}>
            Hesap Sahibi
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            placeholder="Hesap sahibinin adı"
            placeholderTextColor={colors.textSecondary}
            value={bankAccountName}
            onChangeText={setBankAccountName}
            editable={!locked && !loading}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: colors.text }]}>
            IBAN
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            placeholder="TR00 0000 0000 0000 0000 0000 00"
            placeholderTextColor={colors.textSecondary}
            value={bankAccountIban}
            onChangeText={setBankAccountIban}
            editable={!locked && !loading}
            autoCapitalize="characters"
            maxLength={34}
          />
        </View>
      </View>

      <Button
        onPress={handleSubmit}
        disabled={locked || loading || !bankAccountName.trim() || !bankAccountIban.trim()}
        loading={loading}
        style={styles.button}
      >
        {locked ? 'Tamamlandı' : 'Kaydet'}
      </Button>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
  },
  formContainer: {
    gap: 24,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  button: {
    marginTop: 8,
  },
}); 