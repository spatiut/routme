import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Keyboard,
  TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@contexts/ThemeContext';
import { Place } from '@/services/api/types';
import * as Location from 'expo-location';
import { extractCityFromAddress, extractDistrictFromAddress, extractNeighborhoodFromAddress } from '@/utils/locationhelpers';

interface LocationDetails {
  address: string;
  latitude: number;
  longitude: number;
  placeId: string;
  city: string;
  district: string;
  neighborhood: string;
  formattedAddress?: string;
}

interface Props {
  value: string;
  onChange: (location: LocationDetails | null) => void;
  onSearch: (query: string) => void;
  suggestions: Place[];
  loading?: boolean;
  label?: string;
  error?: string;
  required?: boolean;
  placeholder?: string;
}

const suggestedPlaces: LocationDetails[] = [
  {
    address: 'Taksim Meydanı, İstanbul',
    latitude: 41.0369,
    longitude: 28.9859,
    placeId: 'taksim123',
    city: 'İstanbul',
    district: 'Beyoğlu',
    neighborhood: 'Taksim',
    formattedAddress: 'Taksim Meydanı, İstanbul',
  },
  {
    address: 'Kadıköy, İstanbul',
    latitude: 40.9902,
    longitude: 29.0282,
    placeId: 'kadikoy456',
    city: 'İstanbul',
    district: 'Kadıköy',
    neighborhood: 'Moda',
    formattedAddress: 'Kadıköy, İstanbul',
  },
];

export const PlaceAutocomplete: React.FC<Props> = ({
  value,
  onChange,
  onSearch,
  suggestions,
  loading = false,
  label,
  error,
  required = false,
  placeholder = 'Adres veya konum girin',
}) => {
  const { colors } = useTheme();
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const handleInputChange = (text: string) => {
    onSearch(text);
    setShowSuggestions(true);
  };

  const handleSelect = (place: Place) => {
    const formattedAddress = place.formattedAddress || '';
    const locationDetails: LocationDetails = {
      address: formattedAddress,
      latitude: place.location?.lat || 0,
      longitude: place.location?.lng || 0,
      placeId: place.placeId,
      city: extractCityFromAddress(formattedAddress),
      district: extractDistrictFromAddress(formattedAddress),
      neighborhood: extractNeighborhoodFromAddress(formattedAddress),
      formattedAddress,
    };

    onChange(locationDetails);
    setShowSuggestions(false);
  };

  const handleCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const position = await Location.getCurrentPositionAsync();
      const [address] = await Location.reverseGeocodeAsync(position.coords);

      if (address) {
        const formattedAddress = `${address.street}, ${address.city}, ${address.country}`;
        const locationDetails: LocationDetails = {
          address: formattedAddress,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          placeId: 'current-location',
          city: extractCityFromAddress(formattedAddress),
          district: extractDistrictFromAddress(formattedAddress),
          neighborhood: extractNeighborhoodFromAddress(formattedAddress),
          formattedAddress,
        };

        onChange(locationDetails);
        setShowSuggestions(false);
      }
    } catch (error) {
      console.error('Error getting location:', error);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.contentContainer}>
          {label && (
            <Text style={[styles.label, { color: colors.text }]}>
              {label}
              {required && <Text style={{ color: colors.notification }}> *</Text>}
            </Text>
          )}

          <View style={[
            styles.inputContainer,
            { 
              backgroundColor: colors.card,
              borderColor: error ? colors.notification : colors.border,
            }
          ]}>
            <Ionicons name="search" size={20} color={colors.textSecondary} />
            <TextInput
              ref={inputRef}
              value={value}
              onChangeText={handleInputChange}
              onFocus={() => setShowSuggestions(true)}
              placeholder={placeholder}
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { color: colors.text }]}
            />
            {loading && (
              <ActivityIndicator color={colors.primary} style={styles.loadingIndicator} />
            )}
          </View>

          {error && <Text style={[styles.error, { color: colors.notification }]}>{error}</Text>}

          {showSuggestions && (
            <ScrollView
              style={[styles.suggestionsWrapper, { backgroundColor: colors.card }]}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              nestedScrollEnabled
            >
              <TouchableOpacity
                style={[styles.suggestionItem, { borderBottomColor: colors.border }]}
                onPress={handleCurrentLocation}
                activeOpacity={0.7}
              >
                <Ionicons name="location" size={20} color={colors.primary} />
                <Text style={[styles.suggestionText, { color: colors.primary }]}>
                  📍 Şu anki konumumu kullan
                </Text>
              </TouchableOpacity>

              {value.trim() === '' ? (
                suggestedPlaces.map((place, index) => (
                  <TouchableOpacity
                    key={`suggested-${place.placeId}-${index}`}
                    style={[styles.suggestionItem, { borderBottomColor: colors.border }]}
                    onPress={() => {
                      Keyboard.dismiss();
                      onChange(place);
                      setShowSuggestions(false);
                    }}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="location-outline" size={20} color={colors.textSecondary} />
                    <Text style={[styles.suggestionText, { color: colors.text }]}>
                      {place.formattedAddress}
                    </Text>
                  </TouchableOpacity>
                ))
              ) : (
                suggestions.map((place, index) => (
                  <TouchableOpacity
                    key={`api-${place.placeId}-${index}`}
                    style={[styles.suggestionItem, { borderBottomColor: colors.border }]}
                    onPress={() => {
                      Keyboard.dismiss();
                      handleSelect(place);
                    }}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="location-outline" size={20} color={colors.textSecondary} />
                    <Text style={[styles.suggestionText, { color: colors.text }]}>
                      {place.formattedAddress}
                    </Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          )}
        </View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    position: 'relative',
    zIndex: 1000,
  },
  contentContainer: {
    width: '100%',
    position: 'relative',
  },
  label: {
    fontSize: 16,
    marginBottom: 8,
    fontWeight: '500',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 48,
  },
  input: {
    flex: 1,
    fontSize: 16,
    marginLeft: 8,
    padding: 0,
  },
  loadingIndicator: {
    marginLeft: 8,
  },
  error: {
    fontSize: 14,
    marginTop: 4,
  },
  suggestionsWrapper: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ccc',
    maxHeight: 300,
    zIndex: 1001,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
  },
  suggestionText: {
    marginLeft: 12,
    fontSize: 16,
  },
});