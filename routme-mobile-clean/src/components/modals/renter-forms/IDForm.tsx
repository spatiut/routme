import React, { useState, useEffect } from 'react';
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

export const IDForm = ({ locked, pending, onSuccess }: Props) => {
  const { colors } = useTheme();
  const [loading, setLoading] = useState(false);
  const [frontImage, setFrontImage] = useState<string | null>(null);
  const [backImage, setBackImage] = useState<string | null>(null);

  useEffect(() => {
    if (pending) {
      setFrontImage(null);
      setBackImage(null);
    }
  }, [pending]);

  const pickImage = async (type: 'front' | 'back') => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled) {
        if (type === 'front') {
          setFrontImage(result.assets[0].base64 || null);
        } else {
          setBackImage(result.assets[0].base64 || null);
        }
      }
    } catch (error: unknown) {
      logger.error('Failed to pick image', error instanceof Error ? error : new Error(String(error)));
      // Show error
    }
  };

  const handleSubmit = async () => {
    if (!frontImage || !backImage) {
      // Show error
      return;
    }

    setLoading(true);
    try {
      await userProfileService.submitIdentity(frontImage, backImage);
      onSuccess();
    } catch (error: unknown) {
      logger.error('Failed to submit ID', error instanceof Error ? error : new Error(String(error)));
      // Show error
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>
        Kimlik Belgeleri
      </Text>
      <Text style={[styles.description, { color: colors.textSecondary }]}>
        Kimliğinizin ön ve arka yüzünün fotoğrafını yükleyin.
      </Text>

      {pending ? (
        <View style={[styles.pendingContainer, { backgroundColor: colors.card }]}>
          <Ionicons name="time-outline" size={24} color="#007AFF" />
          <Text style={[styles.pendingText, { color: colors.text }]}>
            Kimlik doğrulamanız inceleniyor. Lütfen onay süreci tamamlanana kadar bekleyin.
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.imagesContainer}>
            <View style={styles.imageGroup}>
              <Text style={[styles.imageLabel, { color: colors.text }]}>
                Kimlik Ön Yüz
              </Text>
              <TouchableOpacity
                style={[styles.imagePicker, { 
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                }]}
                onPress={() => pickImage('front')}
                disabled={locked || loading || pending}
              >
                {frontImage ? (
                  <Image source={{ uri: `data:image/jpeg;base64,${frontImage}` }} style={styles.image} />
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

            <View style={styles.imageGroup}>
              <Text style={[styles.imageLabel, { color: colors.text }]}>
                Kimlik Arka Yüz
              </Text>
              <TouchableOpacity
                style={[styles.imagePicker, { 
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                }]}
                onPress={() => pickImage('back')}
                disabled={locked || loading || pending}
              >
                {backImage ? (
                  <Image source={{ uri: `data:image/jpeg;base64,${backImage}` }} style={styles.image} />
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
            disabled={locked || loading || pending || !frontImage || !backImage}
            loading={loading}
            style={styles.button}
          >
            {locked ? 'Tamamlandı' : 'Gönder'}
          </Button>
        </>
      )}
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