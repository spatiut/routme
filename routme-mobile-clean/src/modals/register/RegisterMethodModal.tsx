import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  TouchableOpacity,
  Animated,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@components/ui/Button';

// Constants
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MODAL_WIDTH = Math.min(SCREEN_WIDTH * 0.9, 400);

interface RegisterMethodModalProps {
  onBack: () => void;
  onEmailPress: () => void;
  onPhonePress: () => void;
  onClose: () => void;
}

export const RegisterMethodModal: React.FC<RegisterMethodModalProps> = ({
  onBack,
  onEmailPress,
  onPhonePress,
  onClose,
}) => {
  const [fadeAnim] = React.useState(new Animated.Value(0));

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const handleBack = useCallback(() => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      onBack();
    });
  }, [fadeAnim, onBack]);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <View style={styles.header}>
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>Sign in to continue</Text>

          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

          <View style={styles.form}>
            <Button
              onPress={onEmailPress}
              style={styles.button}
              variant="outline"
              leftIcon={<Ionicons name="mail-outline" size={24} color="#4F46E5" />}
            >
              Continue with Email
            </Button>

            <Button
              onPress={onPhonePress}
              style={styles.button}
              variant="outline"
              leftIcon={<Ionicons name="phone-portrait-outline" size={24} color="#4F46E5" />}
            >
              Continue with Phone
            </Button>

            <TouchableOpacity onPress={handleBack} style={styles.backButton}>
              <Ionicons name="arrow-back" size={20} color="#4F46E5" style={styles.backIcon} />
              <Text style={styles.backButtonText}>Back to Sign In</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
  },
  content: {
    borderRadius: 16,
    padding: 20,
    width: MODAL_WIDTH,
    elevation: 5,
  },
  header: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    position: 'relative',
  },
  
  closeButton: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    padding: 8,
    zIndex: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  form: {
    gap: 16,
  },
  button: {
    marginTop: 8,
    height: 48,
  },
  backButton: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    marginRight: 8,
  },
  backButtonText: {
    color: '#4F46E5',
    fontSize: 14,
    fontWeight: '500',
  },
});