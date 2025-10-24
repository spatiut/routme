import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '@contexts/ThemeContext';
import { Button } from '@components/ui/Button';
import { logger } from '@services/logger';
import { userProfileService } from '@services/api/userProfileService';

type Props = {
  locked: boolean;
  pending: boolean;
  onSuccess: () => void;
};

export const SelfieForm = ({ locked, pending, onSuccess }: Props) => {
  const { colors } = useTheme();
  const [loading, setLoading] = useState(false);
  const [selfieImage, setSelfieImage] = useState<string | null>(null);

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled) {
        setSelfieImage(result.assets[0].base64 || null);
      }
    } catch (error: unknown) {
      logger.error('Failed to pick image', error instanceof Error ? error : new Error(String(error)));
      // Show error
    }
  };

  const handleSubmit = async () => {
    if (!selfieImage) {
      // Show error
      return;
    }

    setLoading(true);
    try {
      await userProfileService.submitSelfie(selfieImage);
      onSuccess();
    } catch (error: unknown) {
      logger.error('Failed to submit selfie', error instanceof Error ? error : new Error(String(error)));
      // Show error
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>
        Selfie Fotoğrafı
      </Text>
      <Text style={[styles.description, { color: colors.textSecondary }]}>
        Kimliğinizle eşleştiğinizi doğrulamak için bir selfie fotoğrafı yükleyin.
      </Text>

      {pending && (
        <View style={[styles.pendingContainer, { backgroundColor: colors.card }]}>
          <Ionicons name="time-outline" size={24} color="#007AFF" />
          <Text style={[styles.pendingText, { color: colors.text }]}>
            Selfie doğrulamanız inceleniyor. Lütfen onay süreci tamamlanana kadar bekleyin.
          </Text>
        </View>
      )}

      <View style={styles.imageContainer}>
        <TouchableOpacity
          style={[styles.imagePicker, { 
            backgroundColor: colors.card,
            borderColor: colors.border,
          }]}
          onPress={pickImage}
          disabled={locked || loading || pending}
        >
          {selfieImage ? (
            <Image source={{ uri: `data:image/jpeg;base64,${selfieImage}` }} style={styles.image} />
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

      <Button
        onPress={handleSubmit}
        disabled={locked || loading || pending || !selfieImage}
        loading={loading}
        style={styles.button}
      >
        {locked ? 'Tamamlandı' : 'Gönder'}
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
  pendingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 8,
  },
  pendingText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  imageContainer: {
    alignItems: 'center',
  },
  imagePicker: {
    width: 200,
    height: 200,
    borderWidth: 1,
    borderRadius: 100,
    overflow: 'hidden',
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