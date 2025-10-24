import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@contexts/ThemeContext';
import { PlaceAutocomplete } from '../search/PlaceAutocomplete';
import { Calendar, TimePicker } from '../search/calendar';
import { vehicleService } from '@/lib/serviceInstances';
import { useToast } from '@contexts/ToastContext';
import { usePlaces } from '@/hooks/usePlaces';
import * as ImagePicker from 'expo-image-picker';
import { Vehicle } from '@/services/api/types';

interface EditVehicleModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  vehicle: Vehicle;
}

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

export const EditVehicleModal: React.FC<EditVehicleModalProps> = ({
  visible,
  onClose,
  onSuccess,
  vehicle,
}) => {
  const theme = useTheme();
  const { showToast } = useToast();
  const { colors } = theme;
  const { suggestions, isLoading: locationLoading, searchPlaces } = usePlaces();

  // Form states
  const [loading, setLoading] = useState(false);
  const [brand, setBrand] = useState(vehicle.brand);
  const [model, setModel] = useState(vehicle.model);
  const [year, setYear] = useState(vehicle.year.toString());
  const [color, setColor] = useState(vehicle.color);
  const [pricePerDay, setPricePerDay] = useState(vehicle.pricePerDay.toString());
  const [vehiclePlate, setVehiclePlate] = useState(vehicle.vehiclePlate);
  const [mileage, setMileage] = useState(vehicle.mileage?.toString() || '');
  const [fuelType, setFuelType] = useState<'diesel' | 'gasoline' | 'electric' | 'hybrid'>(vehicle.fuelType as 'diesel' | 'gasoline' | 'electric' | 'hybrid');
  const [gearType, setGearType] = useState<'manual' | 'automatic'>(vehicle.gearType as 'manual' | 'automatic');
  const [seatCount, setSeatCount] = useState(vehicle.seatCount?.toString() || '');
  const [description, setDescription] = useState(vehicle.description || '');

  // Location states
  const [location, setLocation] = useState<LocationDetails | null>({
    address: vehicle.formattedAddress || '',
    latitude: vehicle.latitude || 0,
    longitude: vehicle.longitude || 0,
    placeId: '',
    city: vehicle.locationCity || '',
    district: vehicle.locationDistrict || '',
    neighborhood: vehicle.locationNeighborhood || '',
    formattedAddress: vehicle.formattedAddress || '',
  });
  const [locationSearch, setLocationSearch] = useState(vehicle.formattedAddress || '');

  // Availability states
  const [availableFromDate, setAvailableFromDate] = useState<Date | null>(
    vehicle.availableFromDate ? new Date(vehicle.availableFromDate) : null
  );
  const [availableFromTime, setAvailableFromTime] = useState(vehicle.availableFromTime || '');
  const [availableUntilDate, setAvailableUntilDate] = useState<Date | null>(
    vehicle.availableUntilDate ? new Date(vehicle.availableUntilDate) : null
  );
  const [availableUntilTime, setAvailableUntilTime] = useState(vehicle.availableUntilTime || '');

  // Add new states for picker visibility
  const [showStartCalendar, setShowStartCalendar] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndCalendar, setShowEndCalendar] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);

  // Image states
  const [selectedImages, setSelectedImages] = useState<string[]>(vehicle.imageUrls);
  const [uploadingImages, setUploadingImages] = useState(false);

  const handleLocationSearch = async (query: string) => {
    setLocationSearch(query);
    await searchPlaces(query);
  };

  const handleLocationSelect = (selectedLocation: LocationDetails | null) => {
    setLocation(selectedLocation);
    if (selectedLocation) {
      setLocationSearch(selectedLocation.formattedAddress || selectedLocation.address);
    }
  };

  const pickImage = async () => {
    if (selectedImages.length >= 6) {
      showToast('En fazla 6 fotoğraf yükleyebilirsiniz', 'error');
      return;
    }

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showToast('Fotoğraf seçmek için izin gerekiyor', 'error');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });

    if (!result.canceled) {
      setSelectedImages([...selectedImages, result.assets[0].uri]);
    }
  };

  const removeImage = (index: number) => {
    setSelectedImages(selectedImages.filter((_, i) => i !== index));
  };

  const uploadImages = async () => {
    if (selectedImages.length === 0) {
      showToast('En az 1 fotoğraf yüklemelisiniz', 'error');
      return false;
    }

    try {
      setUploadingImages(true);
      const formData = new FormData();
      
      // Only upload new images (those that don't start with http)
      const newImages = selectedImages.filter(uri => !uri.startsWith('http'));
      
      newImages.forEach((uri, index) => {
        const filename = uri.split('/').pop();
        const match = /\.(\w+)$/.exec(filename || '');
        const type = match ? `image/${match[1]}` : 'image/jpeg';
        
        formData.append('files', {
          uri,
          name: filename,
          type,
        } as any);
      });

      if (newImages.length > 0) {
        const response = await vehicleService.uploadVehicleImages(formData);
        // Combine existing URLs with new ones
        const existingUrls = selectedImages.filter(uri => uri.startsWith('http'));
        return [...existingUrls, ...response.imageUrls];
      }

      return selectedImages;
    } catch (error) {
      console.error('Error uploading images:', error);
      showToast('Fotoğraflar yüklenirken bir hata oluştu', 'error');
      return false;
    } finally {
      setUploadingImages(false);
    }
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);

      if (!location) {
        showToast('Lütfen konum bilgilerini girin', 'error');
        return;
      }

      if (!availableFromDate || !availableFromTime || !availableUntilDate || !availableUntilTime) {
        showToast('Lütfen müsaitlik tarihlerini girin', 'error');
        return;
      }

      // Upload images first
      const imageUrls = await uploadImages();
      if (!imageUrls) return;

      const vehicleData = {
        brand,
        model,
        year: parseInt(year),
        color,
        pricePerDay: parseFloat(pricePerDay),
        vehiclePlate,
        availableFromDate: availableFromDate.toISOString(),
        availableFromTime,
        availableUntilDate: availableUntilDate.toISOString(),
        availableUntilTime,
        locationCity: location.city,
        locationDistrict: location.district,
        locationNeighborhood: location.neighborhood,
        formattedAddress: location.formattedAddress,
        postalCode: '', // TODO: Add postal code field
        latitude: location.latitude,
        longitude: location.longitude,
        mileage: mileage ? parseInt(mileage) : undefined,
        fuelType,
        gearType,
        seatCount: seatCount ? parseInt(seatCount) : undefined,
        description,
        imageUrls,
      };

      console.log('Updating vehicle with data:', vehicleData);

      const response = await vehicleService.updateVehicle(vehicle.id.toString(), vehicleData);
      console.log('Vehicle updated successfully:', response);

      showToast('Araç başarıyla güncellendi', 'success');
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error updating vehicle:', error);
      const errorMessage = error instanceof Error ? error.message : 'Araç güncellenirken bir hata oluştu';
      showToast(errorMessage, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
        <View style={[styles.modalHeader, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
          <TouchableOpacity 
            onPress={onClose}
            style={styles.modalCloseButton}
          >
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.modalTitle, { color: colors.text }]}>
            Araç Düzenle
          </Text>
          <View style={styles.modalHeaderSpacer} />
        </View>

        <View style={styles.modalContent}>
          <ScrollView 
            style={styles.formContainer} 
            keyboardShouldPersistTaps="always"
            keyboardDismissMode="on-drag"
          >
            {/* Image Upload Section */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Fotoğraflar</Text>
              <View style={styles.imageUploadContainer}>
                <View style={styles.imageGrid}>
                  {selectedImages.map((uri, index) => (
                    <View key={index} style={styles.imageWrapper}>
                      <Image source={{ uri }} style={styles.imagePreview} />
                      <TouchableOpacity
                        style={styles.removeImageButton}
                        onPress={() => removeImage(index)}
                      >
                        <Ionicons name="close-circle" size={24} color="red" />
                      </TouchableOpacity>
                    </View>
                  ))}
                  {selectedImages.length < 6 && (
                    <TouchableOpacity
                      style={[styles.addImageButton, { backgroundColor: colors.card }]}
                      onPress={pickImage}
                    >
                      <View style={styles.addImageContent}>
                        <Ionicons name="add" size={32} color={colors.text} />
                        <Text style={[styles.addImageText, { color: colors.text }]}>
                          Fotoğraf Ekle
                        </Text>
                      </View>
                    </TouchableOpacity>
                  )}
                </View>
                <Text style={[styles.imageUploadHint, { color: colors.textSecondary }]}>
                  En az 1, en fazla 6 fotoğraf yükleyebilirsiniz
                </Text>
              </View>
            </View>

            {/* Basic Information */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Temel Bilgiler</Text>
              <View style={styles.inputGroup}>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.card, color: colors.text }]}
                  placeholder="Marka"
                  placeholderTextColor={colors.textSecondary}
                  value={brand}
                  onChangeText={setBrand}
                />
                <TextInput
                  style={[styles.input, { backgroundColor: colors.card, color: colors.text }]}
                  placeholder="Model"
                  placeholderTextColor={colors.textSecondary}
                  value={model}
                  onChangeText={setModel}
                />
                <TextInput
                  style={[styles.input, { backgroundColor: colors.card, color: colors.text }]}
                  placeholder="Yıl"
                  placeholderTextColor={colors.textSecondary}
                  value={year}
                  onChangeText={setYear}
                  keyboardType="numeric"
                />
                <TextInput
                  style={[styles.input, { backgroundColor: colors.card, color: colors.text }]}
                  placeholder="Renk"
                  placeholderTextColor={colors.textSecondary}
                  value={color}
                  onChangeText={setColor}
                />
                <TextInput
                  style={[styles.input, { backgroundColor: colors.card, color: colors.text }]}
                  placeholder="Günlük Fiyat (₺)"
                  placeholderTextColor={colors.textSecondary}
                  value={pricePerDay}
                  onChangeText={setPricePerDay}
                  keyboardType="numeric"
                />
                <TextInput
                  style={[styles.input, { backgroundColor: colors.card, color: colors.text }]}
                  placeholder="Plaka"
                  placeholderTextColor={colors.textSecondary}
                  value={vehiclePlate}
                  onChangeText={setVehiclePlate}
                />
              </View>
            </View>

            {/* Additional Information */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Ek Bilgiler</Text>
              <View style={styles.inputGroup}>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.card, color: colors.text }]}
                  placeholder="Kilometre"
                  placeholderTextColor={colors.textSecondary}
                  value={mileage}
                  onChangeText={setMileage}
                  keyboardType="numeric"
                />
                <View style={[styles.pickerContainer, { backgroundColor: colors.card }]}>
                  <Text style={[styles.pickerLabel, { color: colors.text }]}>Yakıt Tipi</Text>
                  <View style={styles.pickerOptions}>
                    {['diesel', 'gasoline', 'electric', 'hybrid'].map((type) => (
                      <TouchableOpacity
                        key={type}
                        style={[
                          styles.pickerOption,
                          fuelType === type && { backgroundColor: colors.primary },
                        ]}
                        onPress={() => setFuelType(type as any)}
                      >
                        <Text
                          style={[
                            styles.pickerOptionText,
                            { color: fuelType === type ? 'white' : colors.text },
                          ]}
                        >
                          {type.charAt(0).toUpperCase() + type.slice(1)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
                <View style={[styles.pickerContainer, { backgroundColor: colors.card }]}>
                  <Text style={[styles.pickerLabel, { color: colors.text }]}>Vites Tipi</Text>
                  <View style={styles.pickerOptions}>
                    {['manual', 'automatic'].map((type) => (
                      <TouchableOpacity
                        key={type}
                        style={[
                          styles.pickerOption,
                          gearType === type && { backgroundColor: colors.primary },
                        ]}
                        onPress={() => setGearType(type as any)}
                      >
                        <Text
                          style={[
                            styles.pickerOptionText,
                            { color: gearType === type ? 'white' : colors.text },
                          ]}
                        >
                          {type === 'manual' ? 'Manuel' : 'Otomatik'}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.card, color: colors.text }]}
                  placeholder="Koltuk Sayısı"
                  placeholderTextColor={colors.textSecondary}
                  value={seatCount}
                  onChangeText={setSeatCount}
                  keyboardType="numeric"
                />
                <TextInput
                  style={[
                    styles.input,
                    styles.textArea,
                    { backgroundColor: colors.card, color: colors.text },
                  ]}
                  placeholder="Açıklama"
                  placeholderTextColor={colors.textSecondary}
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  numberOfLines={4}
                />
              </View>
            </View>

            {/* Location */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Konum</Text>
              <PlaceAutocomplete
                value={locationSearch}
                onChange={handleLocationSelect}
                onSearch={handleLocationSearch}
                suggestions={suggestions}
                loading={locationLoading}
                label="Araç Konumu"
                required
              />
            </View>

            {/* Availability */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Müsaitlik</Text>
              <View style={styles.availabilityContainer}>
                <View style={styles.availabilitySection}>
                  <Text style={[styles.availabilityLabel, { color: colors.text }]}>Başlangıç</Text>
                  <TouchableOpacity
                    style={[styles.dateTimeInput, { backgroundColor: colors.card }]}
                    onPress={() => setShowStartCalendar(true)}
                  >
                    <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
                    <Text style={[styles.dateTimeText, { color: colors.text }]}>
                      {availableFromDate ? availableFromDate.toLocaleDateString('tr-TR') : 'Tarih seçin'}
                    </Text>
                  </TouchableOpacity>
                  {showStartCalendar && (
                    <View style={styles.pickerWrapper}>
                      <Calendar
                        onDateSelect={(date) => {
                          setAvailableFromDate(date || undefined);
                          setShowStartCalendar(false);
                        }}
                        value={availableFromDate || undefined}
                      />
                    </View>
                  )}
                  <TouchableOpacity
                    style={[styles.dateTimeInput, { backgroundColor: colors.card }]}
                    onPress={() => setShowStartTimePicker(true)}
                  >
                    <Ionicons name="time-outline" size={20} color={colors.textSecondary} />
                    <Text style={[styles.dateTimeText, { color: colors.text }]}>
                      {availableFromTime || 'Saat seçin'}
                    </Text>
                  </TouchableOpacity>
                  {showStartTimePicker && (
                    <View style={styles.pickerWrapper}>
                      <TimePicker
                        selectedDate={availableFromDate || new Date()}
                        value={availableFromTime}
                        onTimeSelect={(time) => {
                          setAvailableFromTime(time);
                          setShowStartTimePicker(false);
                        }}
                      />
                    </View>
                  )}
                </View>

                <View style={styles.availabilitySection}>
                  <Text style={[styles.availabilityLabel, { color: colors.text }]}>Bitiş</Text>
                  <TouchableOpacity
                    style={[styles.dateTimeInput, { backgroundColor: colors.card }]}
                    onPress={() => setShowEndCalendar(true)}
                  >
                    <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
                    <Text style={[styles.dateTimeText, { color: colors.text }]}>
                      {availableUntilDate ? availableUntilDate.toLocaleDateString('tr-TR') : 'Tarih seçin'}
                    </Text>
                  </TouchableOpacity>
                  {showEndCalendar && (
                    <View style={styles.pickerWrapper}>
                      <Calendar
                        onDateSelect={(date) => {
                          setAvailableUntilDate(date || undefined);
                          setShowEndCalendar(false);
                        }}
                        value={availableUntilDate || undefined}
                      />
                    </View>
                  )}
                  <TouchableOpacity
                    style={[styles.dateTimeInput, { backgroundColor: colors.card }]}
                    onPress={() => setShowEndTimePicker(true)}
                  >
                    <Ionicons name="time-outline" size={20} color={colors.textSecondary} />
                    <Text style={[styles.dateTimeText, { color: colors.text }]}>
                      {availableUntilTime || 'Saat seçin'}
                    </Text>
                  </TouchableOpacity>
                  {showEndTimePicker && (
                    <View style={styles.pickerWrapper}>
                      <TimePicker
                        selectedDate={availableUntilDate || new Date()}
                        value={availableUntilTime}
                        onTimeSelect={(time) => {
                          setAvailableUntilTime(time);
                          setShowEndTimePicker(false);
                        }}
                      />
                    </View>
                  )}
                </View>
              </View>
            </View>
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <TouchableOpacity
              style={[styles.submitButton, { backgroundColor: colors.primary }]}
              onPress={handleSubmit}
              disabled={loading || uploadingImages}
            >
              {loading || uploadingImages ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.submitButtonText}>Değişiklikleri Kaydet</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    paddingTop: Platform.OS === 'ios' ? 18 : 16,
  },
  modalCloseButton: {
    padding: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
  },
  modalHeaderSpacer: {
    width: 40,
  },
  modalContent: {
    flex: 1,
  },
  formContainer: {
    flex: 1,
    padding: 16,
    paddingTop: 8,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  inputGroup: {
    gap: 12,
  },
  input: {
    height: 48,
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  pickerContainer: {
    padding: 16,
    borderRadius: 8,
  },
  pickerLabel: {
    fontSize: 16,
    marginBottom: 8,
  },
  pickerOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pickerOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  pickerOptionText: {
    fontSize: 14,
  },
  availabilityContainer: {
    gap: 16,
  },
  availabilitySection: {
    gap: 8,
  },
  availabilityLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
  },
  submitButton: {
    height: 48,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  dateTimeInput: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderRadius: 8,
    paddingHorizontal: 16,
    gap: 8,
  },
  dateTimeText: {
    fontSize: 16,
  },
  pickerWrapper: {
    marginTop: 8,
    borderRadius: 8,
    overflow: 'hidden',
  },
  imageUploadContainer: {
    marginBottom: 16,
  },
  imageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  imageWrapper: {
    width: '48%',
    aspectRatio: 16 / 9,
    position: 'relative',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  removeImageButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: 'white',
    borderRadius: 12,
  },
  addImageButton: {
    width: '48%',
    aspectRatio: 16 / 9,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderStyle: 'dashed',
  },
  addImageContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addImageText: {
    fontSize: 12,
  },
  imageUploadHint: {
    fontSize: 12,
    marginTop: 4,
  },
}); 