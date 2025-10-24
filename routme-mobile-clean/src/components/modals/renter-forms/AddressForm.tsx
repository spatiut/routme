import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView } from 'react-native';
import { useTheme } from '@contexts/ThemeContext';
import { Button } from '@components/ui/Button';
import { logger } from '@services/logger';
import { userProfileService } from '@services/api/userProfileService';

type Props = {
  locked: boolean;
  onSuccess: () => void;
};

type AddressForm = {
  country: string;
  city: string;
  district: string;
  fullAddress: string;
  postalCode: string;
};

export const AddressForm = ({ locked, onSuccess }: Props) => {
  const { colors } = useTheme();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<AddressForm>({
    country: '',
    city: '',
    district: '',
    fullAddress: '',
    postalCode: '',
  });

  const handleChange = (field: keyof AddressForm, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (Object.values(form).some(value => !value)) {
      // Show error
      return;
    }

    setLoading(true);
    try {
      await userProfileService.updateAddress(form);
      onSuccess();
    } catch (error) {
      logger.error('Failed to update address', error as Error);
      // Show error
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>
        Adres Bilgileri
      </Text>
      <Text style={[styles.description, { color: colors.textSecondary }]}>
        Size ulaşabilmemiz için adres bilgilerinizi girin.
      </Text>

      <ScrollView style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: colors.text }]}>Ülke</Text>
          <TextInput
            style={[styles.input, { 
              color: colors.text,
              backgroundColor: colors.card,
              borderColor: colors.border,
            }]}
            placeholder="Türkiye"
            placeholderTextColor={colors.textSecondary}
            value={form.country}
            onChangeText={(value) => handleChange('country', value)}
            editable={!locked && !loading}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: colors.text }]}>İl</Text>
          <TextInput
            style={[styles.input, { 
              color: colors.text,
              backgroundColor: colors.card,
              borderColor: colors.border,
            }]}
            placeholder="İstanbul"
            placeholderTextColor={colors.textSecondary}
            value={form.city}
            onChangeText={(value) => handleChange('city', value)}
            editable={!locked && !loading}
          />
        </View>

        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1 }]}>
            <Text style={[styles.label, { color: colors.text }]}>İlçe</Text>
            <TextInput
              style={[styles.input, { 
                color: colors.text,
                backgroundColor: colors.card,
                borderColor: colors.border,
              }]}
              placeholder="Beşiktaş"
              placeholderTextColor={colors.textSecondary}
              value={form.district}
              onChangeText={(value) => handleChange('district', value)}
              editable={!locked && !loading}
            />
          </View>

          <View style={[styles.inputGroup, { flex: 0.4 }]}>
            <Text style={[styles.label, { color: colors.text }]}>Posta Kodu</Text>
            <TextInput
              style={[styles.input, { 
                color: colors.text,
                backgroundColor: colors.card,
                borderColor: colors.border,
              }]}
              placeholder="34567"
              placeholderTextColor={colors.textSecondary}
              value={form.postalCode}
              onChangeText={(value) => handleChange('postalCode', value)}
              keyboardType="number-pad"
              maxLength={5}
              editable={!locked && !loading}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: colors.text }]}>Tam Adres</Text>
          <TextInput
            style={[styles.input, { 
              color: colors.text,
              backgroundColor: colors.card,
              borderColor: colors.border,
              height: 100,
              textAlignVertical: 'top',
            }]}
            placeholder="Mahalle, sokak, bina no, daire no"
            placeholderTextColor={colors.textSecondary}
            value={form.fullAddress}
            onChangeText={(value) => handleChange('fullAddress', value)}
            multiline
            numberOfLines={4}
            editable={!locked && !loading}
          />
        </View>

        <Button
          onPress={handleSubmit}
          disabled={locked || loading || Object.values(form).some(value => !value)}
          loading={loading}
          style={styles.button}
        >
          {locked ? 'Tamamlandı' : 'Kaydet ve Devam Et'}
        </Button>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 24,
  },
  form: {
    gap: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  button: {
    marginTop: 24,
  },
}); 