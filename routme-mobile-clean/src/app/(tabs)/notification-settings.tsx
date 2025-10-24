import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@contexts/ThemeContext';
import { notificationService, NotificationPreferences } from '@services/api/notification.service';
import { logger } from '@services/logger';

export default function NotificationSettingsScreen() {
  const { colors } = useTheme();
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    bookingNotifications: true,
    messageNotifications: true,
    systemNotifications: true,
    reminderNotifications: true,
    emailNotifications: true,
    pushNotifications: true,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    try {
      setLoading(true);
      const prefs = await notificationService.getNotificationPreferences();
      setPreferences(prefs);
    } catch (error) {
      logger.error('Error loading notification preferences:', error instanceof Error ? error : new Error(String(error)));
      // Use default preferences if loading fails
    } finally {
      setLoading(false);
    }
  };

  const updatePreference = async (key: keyof NotificationPreferences, value: boolean) => {
    try {
      const updatedPreferences = { ...preferences, [key]: value };
      setPreferences(updatedPreferences);
      
      await notificationService.updateNotificationPreferences({ [key]: value });
      logger.info(`Updated notification preference: ${String(key)} = ${value}`);
    } catch (error) {
      logger.error('Error updating notification preference:', error instanceof Error ? error : new Error(String(error)));
      // Revert the change if update fails
      setPreferences(preferences);
      Alert.alert('Hata', 'Ayarlar güncellenirken bir hata oluştu. Lütfen tekrar deneyin.');
    }
  };

  const resetToDefaults = () => {
    Alert.alert(
      'Varsayılan Ayarlara Sıfırla',
      'Tüm bildirim ayarlarını varsayılan değerlere sıfırlamak istediğinizden emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sıfırla',
          style: 'destructive',
          onPress: async () => {
            try {
              const defaultPreferences: NotificationPreferences = {
                bookingNotifications: true,
                messageNotifications: true,
                systemNotifications: true,
                reminderNotifications: true,
                emailNotifications: true,
                pushNotifications: true,
              };
              
              await notificationService.updateNotificationPreferences(defaultPreferences);
              setPreferences(defaultPreferences);
              logger.info('Reset notification preferences to defaults');
            } catch (error) {
              logger.error('Error resetting notification preferences:', error instanceof Error ? error : new Error(String(error)));
              Alert.alert('Hata', 'Ayarlar sıfırlanırken bir hata oluştu. Lütfen tekrar deneyin.');
            }
          },
        },
      ]
    );
  };

  const renderSettingItem = (
    title: string,
    description: string,
    key: keyof NotificationPreferences,
    icon: string
  ) => (
    <View style={[styles.settingItem, { backgroundColor: colors.card }]}>
      <View style={styles.settingHeader}>
        <View style={[styles.iconContainer, { backgroundColor: colors.primary + '20' }]}>
          <Ionicons name={icon as any} size={20} color={colors.primary} />
        </View>
        <View style={styles.settingContent}>
          <Text style={[styles.settingTitle, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
            {description}
          </Text>
        </View>
      </View>
      <Switch
        value={preferences[key]}
        onValueChange={(value) => updatePreference(key, value)}
        trackColor={{ false: colors.border, true: colors.primary + '40' }}
        thumbColor={preferences[key] ? colors.primary : colors.textSecondary}
      />
    </View>
  );

  const renderSection = (title: string, children: React.ReactNode) => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
      {children}
    </View>
  );

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Bildirim Ayarları</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Hangi bildirimleri almak istediğinizi seçin
        </Text>
      </View>

      {renderSection('Bildirim Türleri', (
        <>
          {renderSettingItem(
            'Rezervasyon Bildirimleri',
            'Rezervasyon durumu, sürücü bilgileri ve yolculuk güncellemeleri',
            'bookingNotifications',
            'car-outline'
          )}
          
          {renderSettingItem(
            'Mesaj Bildirimleri',
            'Sürücü ve yolcu arasındaki mesajlaşma bildirimleri',
            'messageNotifications',
            'chatbubble-outline'
          )}
          
          {renderSettingItem(
            'Sistem Bildirimleri',
            'Uygulama güncellemeleri ve önemli duyurular',
            'systemNotifications',
            'information-circle-outline'
          )}
          
          {renderSettingItem(
            'Hatırlatma Bildirimleri',
            'Yaklaşan yolculuklar ve ödeme hatırlatmaları',
            'reminderNotifications',
            'time-outline'
          )}
        </>
      ))}

      {renderSection('Bildirim Kanalları', (
        <>
          {renderSettingItem(
            'Push Bildirimleri',
            'Telefon bildirimleri ve uygulama içi bildirimler',
            'pushNotifications',
            'phone-portrait-outline'
          )}
          
          {renderSettingItem(
            'E-posta Bildirimleri',
            'E-posta ile gönderilen bildirimler',
            'emailNotifications',
            'mail-outline'
          )}
        </>
      ))}

      <View style={styles.resetSection}>
        <TouchableOpacity
          style={[styles.resetButton, { backgroundColor: colors.error + '20' }]}
          onPress={resetToDefaults}
        >
          <Ionicons name="refresh" size={20} color={colors.error} />
          <Text style={[styles.resetButtonText, { color: colors.error }]}>
            Varsayılan Ayarlara Sıfırla
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.infoSection}>
        <View style={[styles.infoCard, { backgroundColor: colors.card }]}>
          <Ionicons name="information-circle" size={24} color={colors.primary} />
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            Bildirim ayarlarınızı istediğiniz zaman değiştirebilirsiniz. 
            Değişiklikler anında uygulanır.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
  },
  settingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 16,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  resetSection: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  resetButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  infoSection: {
    paddingHorizontal: 16,
    marginBottom: 32,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
}); 