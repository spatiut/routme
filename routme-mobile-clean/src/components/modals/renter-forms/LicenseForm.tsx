import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { useTheme } from '@contexts/ThemeContext';
import { Button } from '@components/ui/Button';
import { logger } from '@services/logger';
import { userProfileService } from '@services/api/userProfileService';

type Props = {
  locked: boolean;
  pending: boolean;
  onSuccess: () => void;
};

export const LicenseForm = ({ locked, pending, onSuccess }: Props) => {
  const { colors } = useTheme();
  const [loading, setLoading] = useState(false);
  const [frontImage, setFrontImage] = useState<string | null>(null);
  const [backImage, setBackImage] = useState<string | null>(null);

  const compressImage = async (uri: string): Promise<string> => {
    try {
      const manipResult = await manipulateAsync(
        uri,
        [{ resize: { width: 800 } }],
        { compress: 0.5, format: SaveFormat.JPEG, base64: true }
      );
      return manipResult.base64 || '';
    } catch (error) {
      logger.error('Failed to compress image', error as Error);
      throw error;
    }
  };

  const pickImage = async (type: 'front' | 'back') => {
    try {
      // Request permission first
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'İzin Gerekli',
          'Fotoğraf seçmek için galeri izni gereklidir.',
          [{ text: 'Tamam' }]
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.5,
        base64: false,
      });

      if (!result.canceled && result.assets[0].uri) {
        const compressedBase64 = await compressImage(result.assets[0].uri);
        if (type === 'front') {
          setFrontImage(compressedBase64);
        } else {
          setBackImage(compressedBase64);
        }
      }
    } catch (error) {
      logger.error('Failed to pick image', error as Error);
      Alert.alert(
        'Hata',
        'Fotoğraf seçilirken bir hata oluştu. Lütfen tekrar deneyin.',
        [{ text: 'Tamam' }]
      );
    }
  };

  const handleSubmit = async () => {
    if (!frontImage || !backImage) {
      Alert.alert(
        'Eksik Bilgi',
        'Lütfen ehliyetin ön ve arka yüzünün fotoğraflarını yükleyin.',
        [{ text: 'Tamam' }]
      );
      return;
    }

    setLoading(true);
    try {
      await userProfileService.submitDriverLicense(frontImage, backImage);
      onSuccess();
    } catch (error) {
      logger.error('Failed to submit driver license', error as Error);
      Alert.alert(
        'Hata',
        'Ehliyet bilgileri gönderilirken bir hata oluştu. Lütfen tekrar deneyin.',
        [{ text: 'Tamam' }]
      );
    } finally {
      setLoading(false);
    }
  };

  if (pending) {
    return (
      <View style={styles.container}>
        <View style={[styles.pendingContainer, { backgroundColor: colors.card }]}>
          <Ionicons name="time-outline" size={24} color={colors.primary} />
          <Text style={[styles.pendingText, { color: colors.text }]}>
            Ehliyet belgeleriniz inceleniyor. Bu işlem 24 saat içinde tamamlanacaktır.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>
        Ehliyet Belgesi
      </Text>
      <Text style={[styles.description, { color: colors.textSecondary }]}>
        Ehliyetinizin ön ve arka yüzünün fotoğrafını yükleyin.
      </Text>

      <View style={styles.imagesContainer}>
        <View style={styles.imageGroup}>
          <Text style={[styles.imageLabel, { color: colors.text }]}>Ön Yüz</Text>
          <TouchableOpacity
            style={[styles.imagePicker, { borderColor: colors.border }]}
            onPress={() => pickImage('front')}
            disabled={locked || loading}
          >
            {frontImage ? (
              <Image
                source={{ uri: `data:image/jpeg;base64,${frontImage}` }}
                style={styles.image}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.placeholder, { backgroundColor: colors.card }]}>
                <Ionicons name="camera-outline" size={32} color={colors.textSecondary} />
                <Text style={[styles.placeholderText, { color: colors.textSecondary }]}>
                  Fotoğraf Seç
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.imageGroup}>
          <Text style={[styles.imageLabel, { color: colors.text }]}>Arka Yüz</Text>
          <TouchableOpacity
            style={[styles.imagePicker, { borderColor: colors.border }]}
            onPress={() => pickImage('back')}
            disabled={locked || loading}
          >
            {backImage ? (
              <Image
                source={{ uri: `data:image/jpeg;base64,${backImage}` }}
                style={styles.image}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.placeholder, { backgroundColor: colors.card }]}>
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
        disabled={locked || loading || !frontImage || !backImage}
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
  imagesContainer: {
    gap: 24,
  },
  imageGroup: {
    gap: 8,
  },
  imageLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  imagePicker: {
    borderWidth: 1,
    borderRadius: 8,
    overflow: 'hidden',
    aspectRatio: 4/3,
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