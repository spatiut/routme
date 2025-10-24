// app/(tabs)/index.tsx
import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Platform,
  StatusBar,
  TouchableOpacity,
  Text,
  Modal,
  TouchableWithoutFeedback,
} from 'react-native';
import { useTheme } from '@contexts/ThemeContext';
import { useSearch } from '@contexts/SearchContext';
import { useNotifications } from '@contexts/NotificationContext';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { PlaceAutocomplete } from '../../components/search/PlaceAutocomplete';
import { Calendar, TimePicker } from '../../components/search/calendar';
import { Ionicons } from '@expo/vector-icons';
import { usePlaces } from '@/hooks/usePlaces';
import { RefreshableScrollView } from '@/components/RefreshableScrollView';
import { NotificationModal } from '@/components/modals/NotificationModal';

export default function HomeScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { setFilters, setIsSearching } = useSearch();
  const { unreadCount } = useNotifications();
  const { searchPlaces, suggestions, isLoading } = usePlaces();
  const [pickupDate, setPickupDate] = useState<Date>(new Date());
  const [dropoffDate, setDropoffDate] = useState<Date>(new Date());
  const [pickupTime, setPickupTime] = useState<string>('');
  const [dropoffTime, setDropoffTime] = useState<string>('');
  const [selectedLocation, setSelectedLocation] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [showPickupCalendar, setShowPickupCalendar] = useState(false);
  const [showDropoffCalendar, setShowDropoffCalendar] = useState(false);
  const [showPickupTime, setShowPickupTime] = useState(false);
  const [showDropoffTime, setShowDropoffTime] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const handleLocationSelect = (location: any) => {
    try {
      if (!location) {
        setSelectedLocation(null);
        setSearchQuery('');
        return;
      }
      setSelectedLocation(location);
      setSearchQuery(location.formattedAddress || location.address || '');
    } catch (error) {
      console.error('Error selecting location:', error);
    }
  };

  const handleSearchQueryChange = (query: string) => {
    setSearchQuery(query);
    searchPlaces(query);
  };

  const handleRefresh = useCallback(async () => {
    // Reset form data to current date
    const now = new Date();
    setPickupDate(now);
    setDropoffDate(now);
    setPickupTime('');
    setDropoffTime('');
    setSelectedLocation(null);
    setSearchQuery('');
    
    // Clear any existing suggestions
    if (searchPlaces) {
      searchPlaces('');
    }
  }, [searchPlaces]);

  const handleSearch = () => {
    if (!searchQuery.trim()) {
      return;
    }

    // Update search context
    setFilters({
      location: searchQuery,
      pickupDate,
      dropoffDate,
      pickupTime,
      dropoffTime,
      latitude: selectedLocation?.latitude,
      longitude: selectedLocation?.longitude,
      placeId: selectedLocation?.placeId || 'current-location',
      city: selectedLocation?.city,
      district: selectedLocation?.district,
      neighborhood: selectedLocation?.neighborhood,
    });
    setIsSearching(true);

    // Navigate to search results
    router.push('/search' as any);
  };

  const renderModal = (
    visible: boolean,
    onClose: () => void,
    children: React.ReactNode
  ) => (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.modalContainer}>
          <TouchableWithoutFeedback>
            <View style={[styles.modalContent, { backgroundColor: colors.background }]}> 
              {children}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}> 
      <StatusBar 
        barStyle={colors.background === '#111827' ? 'light-content' : 'dark-content'} 
        backgroundColor={colors.background} 
      />
      <View style={[styles.header, { backgroundColor: colors.background }]}>
        <View style={styles.headerSpacer} />
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Anasayfa
        </Text>
        <TouchableOpacity 
          style={styles.notificationsButton} 
          onPress={() => setShowNotifications(true)}
        >
          <Ionicons name="notifications-outline" size={24} color={colors.text} />
          {unreadCount > 0 && (
            <View style={styles.unreadCountBadge}>
              <Text style={styles.unreadCountText}>{unreadCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
      <RefreshableScrollView
        style={styles.content}
        onRefresh={handleRefresh}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.searchContainer}>
          <PlaceAutocomplete
            value={searchQuery}
            onChange={handleLocationSelect}
            onSearch={handleSearchQueryChange}
            placeholder="City, Airport or Address"
            required
            loading={isLoading}
            suggestions={suggestions}
          />

          <View style={styles.dateTimeContainer}>
            <View style={styles.dateTimeRow}>
              <TouchableOpacity 
                style={[styles.dateTimeButton, { backgroundColor: colors.card }]} 
                onPress={() => setShowPickupCalendar(true)}
              >
                <Ionicons name="calendar-outline" size={20} color={colors.text} />
                <Text style={[styles.dateTimeText, { color: colors.text }]}>
                  {formatDate(pickupDate)}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.dateTimeButton, { backgroundColor: colors.card }]} 
                onPress={() => setShowPickupTime(true)}
              >
                <Ionicons name="time-outline" size={20} color={colors.text} />
                <Text style={[styles.dateTimeText, { color: colors.text }]}>
                  {pickupTime || 'Pickup Time'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.dateTimeRow}>
              <TouchableOpacity 
                style={[styles.dateTimeButton, { backgroundColor: colors.card }]} 
                onPress={() => setShowDropoffCalendar(true)}
              >
                <Ionicons name="calendar-outline" size={20} color={colors.text} />
                <Text style={[styles.dateTimeText, { color: colors.text }]}>
                  {formatDate(dropoffDate)}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.dateTimeButton, { backgroundColor: colors.card }]} 
                onPress={() => setShowDropoffTime(true)}
              >
                <Ionicons name="time-outline" size={20} color={colors.text} />
                <Text style={[styles.dateTimeText, { color: colors.text }]}>
                  {dropoffTime || 'Dropoff Time'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity 
            style={[styles.searchButton, { backgroundColor: colors.primary }]} 
            onPress={handleSearch}
          >
            <Text style={styles.searchButtonText}>Search</Text>
          </TouchableOpacity>
        </View>
      </RefreshableScrollView>

      {renderModal(
        showPickupCalendar,
        () => setShowPickupCalendar(false),
        <Calendar value={pickupDate} onDateSelect={(date) => {
          setPickupDate(date);
          setShowPickupCalendar(false);
        }} />
      )}

      {renderModal(
        showDropoffCalendar,
        () => setShowDropoffCalendar(false),
        <Calendar value={dropoffDate} onDateSelect={(date) => {
          setDropoffDate(date);
          setShowDropoffCalendar(false);
        }} />
      )}

      {renderModal(
        showPickupTime,
        () => setShowPickupTime(false),
        <TimePicker selectedDate={pickupDate} value={pickupTime} onTimeSelect={(time) => {
          setPickupTime(time);
          setShowPickupTime(false);
        }} />
      )}

      {renderModal(
        showDropoffTime,
        () => setShowDropoffTime(false),
        <TimePicker selectedDate={dropoffDate} value={dropoffTime} onTimeSelect={(time) => {
          setDropoffTime(time);
          setShowDropoffTime(false);
        }} />
      )}

      <NotificationModal
        visible={showNotifications}
        onClose={() => setShowNotifications(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingTop: Platform.OS === 'ios' ? Constants.statusBarHeight + 8 : 16,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    lineHeight: 32,
    textAlign: 'center',
    flex: 1,
  },
  headerSpacer: {
    position: 'absolute',
    width: 16,
    height: '100%',
  },
  notificationsButton: {
    padding: 8,
    position: 'relative',
  },
  unreadCountBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  unreadCountText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  content: { 
    flex: 1
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  searchContainer: { 
    padding: 16, 
    gap: 16 
  },
  dateTimeContainer: { 
    gap: 12 
  },
  dateTimeRow: {
    flexDirection: 'row',
    gap: 12,
  },
  dateTimeButton: { 
    flex: 1,
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: 12, 
    borderRadius: 12,
    gap: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  dateTimeText: { 
    fontSize: 14,
    fontWeight: '500',
  },
  modalContainer: { 
    flex: 1, 
    justifyContent: 'flex-end', 
    backgroundColor: 'rgba(0, 0, 0, 0.5)' 
  },
  modalContent: { 
    borderTopLeftRadius: 20, 
    borderTopRightRadius: 20, 
    padding: 16, 
    paddingBottom: Platform.OS === 'ios' ? 32 : 16 
  },
  searchButton: { 
    height: 48, 
    borderRadius: 12, 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginTop: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  searchButtonText: { 
    color: '#FFFFFF', 
    fontSize: 16, 
    fontWeight: '600' 
  },
});