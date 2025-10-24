import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@contexts/ThemeContext';
import { useAuth } from '@contexts/AuthContext';

const BASE_TABS = [
  { name: 'index', label: 'Ana Sayfa', icon: 'home-outline' },
  { name: 'favorites', label: 'Favoriler', icon: 'heart-outline' },
  { name: 'trips', label: 'Yolculuklar', icon: 'car-outline' },
  { name: 'inbox', label: 'Mesajlar', icon: 'chatbubble-outline' },
  { name: 'profile', label: 'Profil', icon: 'person-outline' },
];

const HOST_TAB = { name: 'my-vehicles', label: 'Araçlarım', icon: 'car-sport-outline' };

export default function TabBar({ state, navigation }: { state: any; navigation: any }) {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { user } = useAuth();

  // Hide tab bar on conversation pages
  const isConversationPage = pathname.includes('/inbox/') && pathname !== '/inbox';
  
  if (isConversationPage) {
    return null;
  }

  // Add host tab if user is logged in and is a host
  const tabs = user?.isHost ? [...BASE_TABS.slice(0, 3), HOST_TAB, ...BASE_TABS.slice(3)] : BASE_TABS;

  return (
    <View style={[
      styles.tabContainer, 
      { 
        paddingBottom: insets.bottom,
        backgroundColor: colors.tabBar,
        borderTopColor: colors.border
      }
    ]}>
      {tabs.map((tab) => {
        const isActive = pathname === `/${tab.name === 'index' ? '' : tab.name}`;
        const activeColor = colors.tabBarActive;
        const inactiveColor = colors.tabBarInactive;

        return (
          <TouchableOpacity
            key={tab.name}
            onPress={() => navigation.navigate(tab.name)}
            style={styles.tab}
            accessibilityRole="button"
            accessibilityState={isActive ? { selected: true } : {}}
            accessibilityLabel={tab.label}
          >
            <Ionicons
              name={isActive ? tab.icon.replace('-outline', '') as any : tab.icon}
              size={28}
              color={isActive ? activeColor : inactiveColor}
            />
            <Text style={[styles.label, { color: isActive ? activeColor : inactiveColor }]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tabContainer: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 12,
    paddingBottom: 12,
    paddingHorizontal: 12,
    justifyContent: 'space-between',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
  },
});