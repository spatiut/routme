import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@contexts/ThemeContext';

interface NotLoggedInViewProps {
  onLoginPress: () => void;
  message?: string;
  title?: string;
  icon?: keyof typeof Ionicons.glyphMap;
}

const { width, height } = Dimensions.get('window');

export const NotLoggedInView: React.FC<NotLoggedInViewProps> = ({
  onLoginPress,
  message = 'Bu sayfayı görüntülemek için giriş yapmanız gerekiyor.',
  title = 'Giriş Yapın',
  icon = 'lock-closed',
}) => {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        {/* Decorative background elements */}
        <View style={[styles.decorativeCircle1, { backgroundColor: colors.primary + '10' }]} />
        <View style={[styles.decorativeCircle2, { backgroundColor: colors.primary + '08' }]} />
        
        {/* Main icon container */}
        <View style={[styles.iconContainer, { backgroundColor: colors.card }]}>
          <View style={[styles.iconBackground, { backgroundColor: colors.primary + '15' }]}>
            <Ionicons name={icon} size={48} color={colors.primary} />
          </View>
        </View>
        
        {/* Title */}
        <Text style={[styles.title, { color: colors.text }]}>
          {title}
        </Text>
        
        {/* Message */}
        <Text style={[styles.message, { color: colors.textSecondary }]}>
          {message}
        </Text>
        
        {/* Features list */}
        <View style={styles.featuresContainer}>
          <View style={styles.featureItem}>
            <View style={[styles.featureIcon, { backgroundColor: colors.primary + '15' }]}>
              <Ionicons name="shield-checkmark" size={16} color={colors.primary} />
            </View>
            <Text style={[styles.featureText, { color: colors.textSecondary }]}>
              Güvenli giriş
            </Text>
          </View>
          
          <View style={styles.featureItem}>
            <View style={[styles.featureIcon, { backgroundColor: colors.primary + '15' }]}>
              <Ionicons name="flash" size={16} color={colors.primary} />
            </View>
            <Text style={[styles.featureText, { color: colors.textSecondary }]}>
              Hızlı erişim
            </Text>
          </View>
          
          <View style={styles.featureItem}>
            <View style={[styles.featureIcon, { backgroundColor: colors.primary + '15' }]}>
              <Ionicons name="star" size={16} color={colors.primary} />
            </View>
            <Text style={[styles.featureText, { color: colors.textSecondary }]}>
              Premium özellikler
            </Text>
          </View>
        </View>
        
        {/* Login button */}
        <TouchableOpacity
          style={[styles.loginButton, { backgroundColor: colors.primary }]}
          onPress={onLoginPress}
          activeOpacity={0.8}
        >
          <Ionicons name="log-in-outline" size={20} color="white" style={styles.buttonIcon} />
          <Text style={styles.loginButtonText}>Giriş Yap</Text>
        </TouchableOpacity>
        
        {/* Additional info */}
        <Text style={[styles.additionalInfo, { color: colors.textSecondary }]}>
          Hesabınız yok mu? Giriş yaparken otomatik olarak oluşturulacaktır.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    position: 'relative',
  },
  content: {
    alignItems: 'center',
    maxWidth: 320,
    width: '100%',
    position: 'relative',
    zIndex: 2,
  },
  decorativeCircle1: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    top: -100,
    right: -100,
    zIndex: 1,
  },
  decorativeCircle2: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    bottom: -75,
    left: -75,
    zIndex: 1,
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  iconBackground: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 16,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  message: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
    paddingHorizontal: 8,
  },
  featuresContainer: {
    width: '100%',
    marginBottom: 40,
    gap: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  featureIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  featureText: {
    fontSize: 15,
    fontWeight: '500',
  },
  loginButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 16,
    minWidth: 200,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  buttonIcon: {
    marginRight: 8,
  },
  loginButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  additionalInfo: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 20,
    lineHeight: 18,
    paddingHorizontal: 16,
  },
}); 