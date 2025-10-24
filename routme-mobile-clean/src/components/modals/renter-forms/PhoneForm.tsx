import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@contexts/ThemeContext';
import { Button } from '@components/ui/Button';
import { logger } from '@services/logger';
import { userProfileService } from '@services/api/userProfileService';

type Props = {
  locked: boolean;
  onSuccess: () => void;
};

export const PhoneForm = ({ locked, onSuccess }: Props) => {
  const { colors } = useTheme();
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!/^\d{10}$/.test(phone)) {
      // Show error
      return;
    }

    setLoading(true);
    try {
      await userProfileService.updatePhone(`+90${phone}`);
      onSuccess();
    } catch (error) {
      logger.error('Failed to update phone', error as Error);
      // Show error
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>
        Telefon Numarası
      </Text>
      <Text style={[styles.description, { color: colors.textSecondary }]}>
        Size ulaşabilmemiz için telefon numaranızı girin.
      </Text>

      <View style={[styles.inputContainer, { borderColor: colors.border }]}>
        <View style={[styles.prefix, { backgroundColor: colors.card }]}>
          <Text style={[styles.prefixText, { color: colors.text }]}>+90</Text>
        </View>
        <TextInput
          style={[styles.input, { color: colors.text }]}
          placeholder="5XX XXX XX XX"
          placeholderTextColor={colors.textSecondary}
          keyboardType="phone-pad"
          maxLength={10}
          value={phone}
          onChangeText={setPhone}
          editable={!locked && !loading}
        />
      </View>

      <Button
        onPress={handleSubmit}
        disabled={locked || loading || !phone}
        loading={loading}
        style={styles.button}
      >
        {locked ? 'Tamamlandı' : 'Kaydet ve Devam Et'}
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
  inputContainer: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 8,
    overflow: 'hidden',
  },
  prefix: {
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: '#E5E5EA',
  },
  prefixText: {
    fontSize: 16,
    fontWeight: '500',
  },
  input: {
    flex: 1,
    padding: 12,
    fontSize: 16,
  },
  button: {
    marginTop: 8,
  },
}); 