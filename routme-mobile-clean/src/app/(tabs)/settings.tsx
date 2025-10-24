import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, StatusBar, Switch, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@contexts/ThemeContext';
import Constants from 'expo-constants';
import { useAuth } from '@contexts/AuthContext';

export default function SettingsScreen() {
  const router = useRouter();
  const { colors, isDarkMode, setThemeMode } = useTheme();
  const { isAuthenticated, logout } = useAuth();

  const handleThemeToggle = () => {
    setThemeMode(isDarkMode ? 'light' : 'dark');
  };

  const handleLogout = async () => {
    try {
      await logout();
      router.replace('/profile' as any);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      Alert.alert(
        'Çıkış Hatası',
        'Çıkış yapılırken bir hata oluştu. Lütfen tekrar deneyin.'
      );
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar 
        barStyle={colors.background === '#111827' ? 'light-content' : 'dark-content'} 
        backgroundColor={colors.background} 
      />
        <View style={[styles.header, { backgroundColor: colors.background }]}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Ayarlar
          </Text>
        </View>

        <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 100 }}>
          {isAuthenticated && (
            <View style={[styles.section, { backgroundColor: colors.card }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Hesap
              </Text>
              <TouchableOpacity 
                style={styles.settingItem}
                onPress={() => router.push('/edit-profile' as any)}
              >
                <Ionicons name="person-outline" size={24} color={colors.text} />
                <Text style={[styles.settingText, { color: colors.text }]}>
                  Profil Düzenle
                </Text>
                <Ionicons name="chevron-forward" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.settingItem}>
                <Ionicons name="card-outline" size={24} color={colors.text} />
                <Text style={[styles.settingText, { color: colors.text }]}>
                  Ödeme Yöntemleri
                </Text>
                <Ionicons name="chevron-forward" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
          )}

          <View style={[styles.section, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Uygulama
            </Text>
            <TouchableOpacity 
              style={styles.settingItem}
              onPress={() => router.push('/(tabs)/notification-settings' as any)}
            >
              <Ionicons name="notifications-outline" size={24} color={colors.text} />
              <Text style={[styles.settingText, { color: colors.text }]}>
                Bildirimler
              </Text>
              <Ionicons name="chevron-forward" size={24} color={colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.settingItem}>
              <Ionicons name="language-outline" size={24} color={colors.text} />
              <Text style={[styles.settingText, { color: colors.text }]}>
                Dil
              </Text>
              <Ionicons name="chevron-forward" size={24} color={colors.textSecondary} />
            </TouchableOpacity>
            <View style={styles.settingItem}>
              <Ionicons name="moon-outline" size={24} color={colors.text} />
              <Text style={[styles.settingText, { color: colors.text }]}>
                Karanlık Mod
              </Text>
              <Switch
                value={isDarkMode}
                onValueChange={handleThemeToggle}
                trackColor={{ false: colors.switchTrack, true: colors.switchActive }}
                thumbColor={colors.switchThumb}
              />
            </View>
          </View>

          <View style={[styles.section, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Destek
            </Text>
            <TouchableOpacity style={styles.settingItem}>
              <Ionicons name="help-circle-outline" size={24} color={colors.text} />
              <Text style={[styles.settingText, { color: colors.text }]}>
                Yardım
              </Text>
              <Ionicons name="chevron-forward" size={24} color={colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.settingItem}>
              <Ionicons name="information-circle-outline" size={24} color={colors.text} />
              <Text style={[styles.settingText, { color: colors.text }]}>
                Hakkında
              </Text>
              <Ionicons name="chevron-forward" size={24} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </ScrollView>
        {isAuthenticated && (
          <TouchableOpacity 
            style={[styles.logoutButton, { backgroundColor: 'red' }]} 
            onPress={handleLogout}
          >
            <Text style={styles.logoutButtonText}>Çıkış Yap</Text>
          </TouchableOpacity>
        )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    paddingTop: Platform.OS === 'ios' ? Constants.statusBarHeight + 8 : 16,
    paddingBottom: 16,
    position: 'relative',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    lineHeight: 32,
    textAlign: 'center',
  },
  backButton: {
    position: 'absolute',
    left: 16,
    top: 64,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    width: 32,
    height: 32,
  },
  headerSpacer: {
    position: 'absolute',
    right: 16,
    width: 16,
    height: '100%',
  },
  headerButton: {
    position: 'absolute',
    right: 16,
    top: 64,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    width: 32,
    height: 32,
  },
  content: {
    flex: 1,
  },
  section: {
    marginTop: 16,
    padding: 16,
    borderRadius: 8,
    marginHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  settingText: {
    flex: 1,
    fontSize: 16,
  },
  logoutButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    margin: 16,
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  logoutButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '500',
  },
}); 