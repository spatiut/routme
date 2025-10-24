import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '@contexts/ThemeContext';
import { Button } from '@components/ui/Button';
import { logger } from '@services/logger';
import { userProfileService } from '@services/api/userProfileService';

type Props = {
  locked: boolean;
  onSuccess: () => void;
};

export const HostProfileForm = ({ locked, onSuccess }: Props) => {
  const { colors } = useTheme();
  const [loading, setLoading] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [hostName, setHostName] = useState('');

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled) {
        setProfileImage(result.assets[0].base64 || null);
      }
    } catch (error: unknown) {
      logger.error('Failed to pick image', error instanceof Error ? error : new Error(String(error)));
      // Show error
    }
  };

  const handleSubmit = async () => {
    if (!profileImage || !hostName.trim()) {
      // Show error
      return;
    }

    setLoading(true);
    try {
      await userProfileService.updateHostProfile(hostName.trim(), profileImage);
      onSuccess();
    } catch (error: unknown) {
      logger.error('Failed to update host profile', error instanceof Error ? error : new Error(String(error)));
      // Show error
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>
        Profil Bilgileri
      </Text>
      <Text style={[styles.description, { color: colors.textSecondary }]}>
        Profil fotoğrafınızı ve ev sahibi adınızı belirleyin.
      </Text>

      <View style={styles.formContainer}>
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: colors.text }]}>
            Ev Sahibi Adı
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
            placeholder="Ev sahibi adınızı girin"
            placeholderTextColor={colors.textSecondary}
            value={hostName}
            onChangeText={setHostName}
            editable={!locked && !loading}
          />
        </View>

        <View style={styles.imageGroup}>
          <Text style={[styles.label, { color: colors.text }]}>
            Profil Fotoğrafı
          </Text>
          <TouchableOpacity
            style={[styles.imagePicker, { 
              backgroundColor: colors.card,
              borderColor: colors.border,
            }]}
            onPress={pickImage}
            disabled={locked || loading}
          >
            {profileImage ? (
              <Image source={{ uri: `data:image/jpeg;base64,${profileImage}` }} style={styles.image} />
            ) : (
              <View style={styles.placeholder}>
                <Ionicons name="camera-outline" size={32} color={colors.textSecondary} />
                <Text style={[styles.placeholderText, { color: colors.textSecondary }]}>
                  Fotoğraf Seç
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <Button
        onPress={handleSubmit}
        disabled={locked || loading || !profileImage || !hostName.trim()}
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
  imageGroup: {
    gap: 8,
  },
  imagePicker: {
    width: 120,
    height: 120,
    borderWidth: 1,
    borderRadius: 60,
    overflow: 'hidden',
    alignSelf: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  placeholderText: {
    fontSize: 14,
  },
  button: {
    marginTop: 8,
  },
}); 