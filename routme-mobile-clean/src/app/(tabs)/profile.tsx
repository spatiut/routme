import React, { useState, useCallback, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, StatusBar, Alert, Image, ScrollView, Dimensions, ActivityIndicator, FlatList } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@contexts/ThemeContext';
import Constants from 'expo-constants';
import { useAuth } from '@contexts/AuthContext';
import { AuthModal } from '@components/modals/AuthModal';
import { BecomeRenterModal } from '@components/modals/become/BecomeRenterModal';
import { BecomeHostModal } from '@components/modals/become/BecomeHostModal';
import { Button } from '@components/ui/Button';
import { RefreshableScrollView } from '@/components/RefreshableScrollView';
import { NotLoggedInView } from '@/components/ui/NotLoggedInView';

import { logger } from '@services/logger';
import { User } from '@services/api/types';

export default function ProfileScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { isAuthenticated, user, logout, getCurrentUser } = useAuth();
  const [authVisible, setAuthVisible] = useState(false);
  const [becomeRenterVisible, setBecomeRenterVisible] = useState(false);
  const [becomeHostVisible, setBecomeHostVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  const { width } = Dimensions.get('window');
  
  const fetchData = async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await getCurrentUser();
      logger.info('Profile data fetched successfully');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setError(errorMessage);
      logger.error('Failed to fetch profile data', new Error(errorMessage));
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const loadData = async () => {
        if (!isActive) return;
        await fetchData();
      };

      loadData();

      return () => {
        isActive = false;
      };
    }, [isAuthenticated])
  );
  
  const handleRefresh = useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }

    try {
      setError(null);
      await getCurrentUser();
      logger.info('Profile refreshed successfully');
    } catch (error) {
      if (error instanceof Error && !error.message.includes('401')) {
        const errorMessage = error.message;
        setError(errorMessage);
        logger.error('Failed to refresh profile', error);
        Alert.alert(
          'Yenileme Hatası',
          'Profil bilgileri yenilenirken bir hata oluştu. Lütfen tekrar deneyin.'
        );
      }
    }
  }, [getCurrentUser, isAuthenticated]);

  const handleLogout = useCallback(async () => {
    try {
      await logout();
      router.replace('/profile' as any);
      logger.info('User logged out successfully');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Logout failed', new Error(errorMessage));
      Alert.alert(
        'Çıkış Hatası',
        'Çıkış yapılırken bir hata oluştu. Lütfen tekrar deneyin.'
      );
    }
  }, [logout, router]);

  const handleBecomeRenter = useCallback(() => {
    if (!isAuthenticated) {
      setAuthVisible(true);
      return;
    }
    setBecomeRenterVisible(true);
  }, [isAuthenticated]);

  const handleBecomeHost = useCallback(() => {
    if (!isAuthenticated) {
      setAuthVisible(true);
      return;
    }
    setBecomeHostVisible(true);
  }, [isAuthenticated]);

  const renderContent = () => {
    if (!isAuthenticated) {
      return (
        <NotLoggedInView
          onLoginPress={() => setAuthVisible(true)}
          title="Profilinize Erişin"
          message="Profil bilgilerinizi görüntülemek, düzenlemek ve hesap ayarlarınızı yönetmek için giriş yapın."
          icon="person-circle"
        />
      );
    }

    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.errorContainer}>
          <Text style={[styles.errorText, { color: colors.textSecondary }]}>
            {error}
          </Text>
        </View>
      );
    }

    if (!user) {
      return (
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <View style={styles.loginPrompt}>
            <Ionicons name="log-in-outline" size={48} color={colors.textSecondary} />
            <Text style={[styles.loginTitle, { color: colors.text }]}>
              Giriş Yapın
            </Text>
            <Text style={[styles.loginDescription, { color: colors.textSecondary }]}>
              Profil bilgilerinizi görüntülemek ve düzenlemek için giriş yapın.
            </Text>
            <Button 
              onPress={() => setAuthVisible(true)}
              variant="primary"
              style={styles.loginButton}
            >
              Giriş Yap / Kayıt Ol
            </Button>
          </View>
        </View>
      );
    }

    return (
      <>
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          {user.isHost && user.isRenter ? (
            // User has both host and renter profiles - show horizontal scroll
            <>
              <ScrollView
                ref={scrollViewRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                style={styles.profileScrollContainer}
                contentContainerStyle={[styles.profileScrollContent, { width: width * 2 }]}
                scrollEventThrottle={16}
                bounces={false}
                scrollEnabled={true}
                decelerationRate="fast"
                onMomentumScrollEnd={(event) => {
                  const offsetX = event.nativeEvent.contentOffset.x;
                  const newPage = Math.round(offsetX / width);
                  const constrainedPage = Math.max(0, Math.min(1, newPage));
                  setCurrentPage(constrainedPage);
                  
                  // Ensure we don't scroll beyond bounds
                  if (newPage !== constrainedPage) {
                    scrollViewRef.current?.scrollTo({ 
                      x: constrainedPage * width, 
                      animated: true 
                    });
                  }
                }}
                onScrollEndDrag={(event) => {
                  const offsetX = event.nativeEvent.contentOffset.x;
                  const newPage = Math.round(offsetX / width);
                  const constrainedPage = Math.max(0, Math.min(1, newPage));
                  setCurrentPage(constrainedPage);
                  
                  // Ensure we don't scroll beyond bounds
                  if (newPage !== constrainedPage) {
                    scrollViewRef.current?.scrollTo({ 
                      x: constrainedPage * width, 
                      animated: true 
                    });
                  }
                }}
                onScroll={(event) => {
                  const offsetX = event.nativeEvent.contentOffset.x;
                  // Prevent scrolling beyond the second page
                  if (offsetX > width) {
                    scrollViewRef.current?.scrollTo({ 
                      x: width, 
                      animated: false 
                    });
                  }
                  // Prevent scrolling before the first page
                  if (offsetX < 0) {
                    scrollViewRef.current?.scrollTo({ 
                      x: 0, 
                      animated: false 
                    });
                  }
                }}
              >
                {/* Host Profile Container */}
                <View style={[styles.profileContainer, { width: width }]}>
                  <View style={styles.profileHeader}>
                    <View style={styles.avatarContainer}>
                      <Image
                        source={{ 
                          uri: user.hostProfile?.profilePhotoUrl || 'https://via.placeholder.com/100'
                        }}
                        style={styles.avatar}
                      />
                    </View>
                    <View style={styles.profileInfo}>
                      <Text style={[styles.profileName, { color: colors.text }]}>
                        {user.hostProfile && 'hostName' in user.hostProfile ? user.hostProfile.hostName : 'Yükleniyor...'}
                      </Text>
                      <Text style={[styles.profileEmail, { color: colors.textSecondary }]}>
                        {user.email || 'Yükleniyor...'}
                      </Text>
                      <View style={styles.profileBadge}>
                        <Ionicons name="home-outline" size={16} color={colors.primary} />
                        <Text style={[styles.profileBadgeText, { color: colors.primary }]}>
                          Ev Sahibi
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Renter Profile Container */}
                <View style={[styles.profileContainer, { width: width }]}>
                  <View style={styles.profileHeader}>
                    <View style={styles.avatarContainer}>
                      <Image
                        source={{ 
                          uri: user.renterProfile?.profilePhotoUrl || 'https://via.placeholder.com/100'
                        }}
                        style={styles.avatar}
                      />
                    </View>
                    <View style={styles.profileInfo}>
                      <Text style={[styles.profileName, { color: colors.text }]}>
                        {user ? `${user.firstName} ${user.lastName}` : 'Yükleniyor...'}
                      </Text>
                      <Text style={[styles.profileEmail, { color: colors.textSecondary }]}>
                        {user.email || 'Yükleniyor...'}
                      </Text>
                      <View style={styles.profileBadge}>
                        <Ionicons name="car-outline" size={16} color={colors.primary} />
                        <Text style={[styles.profileBadgeText, { color: colors.primary }]}>
                          Kiracı
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>
              </ScrollView>

              {/* Page Indicator */}
              <View style={styles.pageIndicator}>
                <View style={[
                  styles.pageDot, 
                  { backgroundColor: currentPage === 0 ? colors.primary : colors.border }
                ]} />
                <View style={[
                  styles.pageDot, 
                  { backgroundColor: currentPage === 1 ? colors.primary : colors.border }
                ]} />
              </View>
            </>
          ) : (
            // User has only one profile type - show single profile
            <View style={styles.profileContainer}>
              <View style={styles.profileHeader}>
                <View style={styles.avatarContainer}>
                  <Image
                    source={{ 
                      uri: user.isHost 
                        ? (user.hostProfile?.profilePhotoUrl || 'https://via.placeholder.com/100')
                        : (user.renterProfile?.profilePhotoUrl || 'https://via.placeholder.com/100')
                    }}
                    style={styles.avatar}
                  />
                </View>
                <View style={styles.profileInfo}>
                  <Text style={[styles.profileName, { color: colors.text }]}>
                    {user.isHost 
                      ? (user.hostProfile && 'hostName' in user.hostProfile ? user.hostProfile.hostName : 'Yükleniyor...')
                      : (user ? `${user.firstName} ${user.lastName}` : 'Yükleniyor...')
                    }
                  </Text>
                  <Text style={[styles.profileEmail, { color: colors.textSecondary }]}>
                    {user.email || 'Yükleniyor...'}
                  </Text>
                  <View style={styles.profileBadge}>
                    <Ionicons 
                      name={user.isHost ? "home-outline" : "car-outline"} 
                      size={16} 
                      color={colors.primary} 
                    />
                    <Text style={[styles.profileBadgeText, { color: colors.primary }]}>
                      {user.isHost ? 'Ev Sahibi' : 'Kiracı'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          )}
        </View>

        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Hesap Durumu
          </Text>
          <View style={styles.statusContainer}>
            <View style={styles.statusRow}>
              <View style={styles.statusLabel}>
                <Ionicons name="mail-outline" size={20} color={colors.text} />
                <Text style={[styles.statusText, { color: colors.text }]}>
                  E-posta Doğrulaması
                </Text>
              </View>
              <View style={[
                styles.statusBadge,
                { backgroundColor: user?.isVerified ? '#34C759' : '#FF3B30' }
              ]}>
                <Text style={styles.statusBadgeText}>
                  {user?.isVerified ? 'Doğrulandı' : 'Doğrulanmadı'}
                </Text>
              </View>
            </View>

            <View style={styles.statusRow}>
              <View style={styles.statusLabel}>
                <Ionicons name="card-outline" size={20} color={colors.text} />
                <Text style={[styles.statusText, { color: colors.text }]}>
                  Kimlik Doğrulaması
                </Text>
              </View>
              <View style={[
                styles.statusBadge,
                { backgroundColor: user?.isIdentityVerified ? '#34C759' : '#FF3B30' }
              ]}>
                <Text style={styles.statusBadgeText}>
                  {user?.isIdentityVerified ? 'Doğrulandı' : 'Doğrulanmadı'}
                </Text>
              </View>
            </View>

            <View style={styles.statusRow}>
              <View style={styles.statusLabel}>
                <Ionicons name="car-outline" size={20} color={colors.text} />
                <Text style={[styles.statusText, { color: colors.text }]}>
                  Ehliyet Doğrulaması
                </Text>
              </View>
              <View style={[
                styles.statusBadge,
                { backgroundColor: user?.isLicenceVerified ? '#34C759' : '#FF3B30' }
              ]}>
                <Text style={styles.statusBadgeText}>
                  {user?.isLicenceVerified ? 'Doğrulandı' : 'Doğrulanmadı'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Hesap Türü
          </Text>
          <View style={styles.accountTypeContainer}>
            <View style={styles.accountTypeColumn}>
              {user?.isHost ? (
                <View style={[styles.accountTypeBadge, { backgroundColor: colors.primary }]}>
                  <Ionicons name="checkmark-circle" size={24} color="white" />
                  <Text style={styles.accountTypeBadgeText}>
                    Araç Sahibi
                  </Text>
                </View>
              ) : (
                <TouchableOpacity 
                  style={[styles.accountTypeButton, { borderColor: colors.primary }]}
                  onPress={handleBecomeHost}
                >
                  <Ionicons 
                    name="home-outline" 
                    size={24} 
                    color={colors.primary} 
                  />
                  <Text style={[styles.accountTypeText, { color: colors.primary }]}>
                    Aracını Kiraya Ver
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            <View style={styles.accountTypeColumn}>
              {user?.isRenter ? (
                <View style={[styles.accountTypeBadge, { backgroundColor: colors.primary }]}>
                  <Ionicons name="checkmark-circle" size={24} color="white" />
                  <Text style={styles.accountTypeBadgeText}>
                    Kiracı
                  </Text>
                </View>
              ) : (
                <TouchableOpacity 
                  style={[styles.accountTypeButton, { borderColor: colors.primary }]}
                  onPress={handleBecomeRenter}
                >
                  <Ionicons 
                    name="car-outline" 
                    size={24} 
                    color={colors.primary} 
                  />
                  <Text style={[styles.accountTypeText, { color: colors.primary }]}>
                    Kiracı Ol
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <View>
            <TouchableOpacity 
              style={styles.formalLink}
              onPress={() => router.push('/(legal)/support' as any)}
            >
              <Ionicons name="help-circle-outline" size={20} color={colors.text} />
              <Text style={[styles.formalLinkText, { color: colors.text }]}>
                Destek
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.formalLink}
              onPress={() => router.push('/(legal)/kvkk' as any)}
            >
              <Ionicons name="shield-checkmark-outline" size={20} color={colors.text} />
              <Text style={[styles.formalLinkText, { color: colors.text }]}>
                KVKK
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.formalLink}
              onPress={() => router.push('/(legal)/terms' as any)}
            >
              <Ionicons name="document-text-outline" size={20} color={colors.text} />
              <Text style={[styles.formalLinkText, { color: colors.text }]}>
                Kullanım Koşulları
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.formalLink}
              onPress={() => router.push('/(legal)/privacy' as any)}
            >
              <Ionicons name="lock-closed-outline" size={20} color={colors.text} />
              <Text style={[styles.formalLinkText, { color: colors.text }]}>
                Gizlilik Politikası
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar 
        barStyle={colors.background === '#111827' ? 'light-content' : 'dark-content'} 
        backgroundColor={colors.background} 
      />
      <View style={[styles.header, { backgroundColor: colors.background }]}>
        <View style={styles.headerSpacer} />
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Profil
        </Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity 
            onPress={() => router.push('/(tabs)/settings' as any)}
            style={styles.headerButton}
          >
            <Ionicons name="settings-outline" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      {!isAuthenticated || loading || error ? (
        renderContent()
      ) : (
        <RefreshableScrollView 
          style={styles.content}
          onRefresh={handleRefresh}
          showsVerticalScrollIndicator={false}
        >
          {renderContent()}
        </RefreshableScrollView>
      )}

      <AuthModal
        visible={authVisible}
        onClose={() => setAuthVisible(false)}
        onSuccess={() => setAuthVisible(false)}
      />

      <BecomeRenterModal
        visible={becomeRenterVisible}
        onClose={() => setBecomeRenterVisible(false)}
      />

      <BecomeHostModal
        visible={becomeHostVisible}
        onClose={() => setBecomeHostVisible(false)}
      />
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
  headerSpacer: {
    position: 'absolute',
    width: 16,
    height: '100%',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    lineHeight: 32,
    textAlign: 'center',
  },
  headerButton: {
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerButtons: {
    position: 'absolute',
    right: 16,
    top: 40,
    bottom: 0,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorContainer: {
    flex: 1,
    margin: 16,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
  },
  section: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
  },
  profileScrollContainer: {
    height: 120,
    overflow: 'hidden',
  },
  profileScrollContent: {
    flexDirection: 'row',
  },
  profileContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  profileInfo: {
    flex: 1,
    gap: 4,
  },
  profileName: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  profileEmail: {
    fontSize: 14,
  },
  profileBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  profileBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  logoutButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    margin: 16,
  },
  logoutButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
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
  loginPrompt: {
    alignItems: 'center',
    padding: 24,
  },
  loginTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  loginDescription: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  loginButton: {
    width: '100%',
    maxWidth: 400,
  },
  footer: {
    padding: 16,
    gap: 16,
  },
  formalLink: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  formalLinkText: {
    fontSize: 18,
  },
  statusContainer: {
    gap: 16,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusText: {
    fontSize: 16,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusBadgeText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
  accountTypeContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  accountTypeColumn: {
    flex: 1,
  },
  accountTypeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: '#FFFFFF',
  },
  accountTypeText: {
    fontSize: 14,
    fontWeight: '500',
  },
  accountTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  accountTypeBadgeText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
  pageIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
  },
  pageDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});