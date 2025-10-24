'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { Autocomplete } from '@react-google-maps/api';
import PlaceAutocompleteInput from '@/components/searchbar/placeautocompleteelement';
import { loadGoogleMapsScript } from '@/lib/loadgooglemapsscript';
import toast from 'react-hot-toast';
import vehicleApi from '@/lib/vehicleapi';
import Calendar from '@/components/searchbar/calendar';
import TimePicker from '@/components/searchbar/timepicker';
import { Car, Plus, MapPin, Clock, Calendar as CalendarIcon, Upload, Image as ImageIcon } from 'lucide-react';

const libraries = ['places'] as ('places')[];

type DistrictData = {
  district: string;
  neighborhoods: string[];
};

export default function AddVehiclePage() {
  const router = useRouter();
  const [autocomplete, setAutocomplete] = useState<google.maps.places.Autocomplete | null>(null);
  const [googleLoaded, setGoogleLoaded] = useState(false);
  const addressInputRef = useRef<HTMLInputElement>(null);
  const [availableNeighborhoods, setAvailableNeighborhoods] = useState<string[]>([]);
  const [istanbulDistricts, setIstanbulDistricts] = useState<DistrictData[]>([]);
  const [selectedFilesText, setSelectedFilesText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [mainImage, setMainImage] = useState<string | null>(null);

  const [availableFromDateOpen, setAvailableFromDateOpen] = useState(false);
  const [availableUntilDateOpen, setAvailableUntilDateOpen] = useState(false);
  const [availableFromTimeOpen, setAvailableFromTimeOpen] = useState(false);
  const [availableUntilTimeOpen, setAvailableUntilTimeOpen] = useState(false);

  const [form, setForm] = useState({
    brand: '',
    model: '',
    year: '',
    color: '',
    pricePerDay: '',
    vehiclePlate: '',
    mileage: '',
    seatCount: '',
    gearType: '',
    fuelType: '',
    description: '',
    imageUrls: [''],
    locationCity: 'istanbul',
    locationDistrict: '',
    locationNeighborhood: '',
    formattedAddress: '',
    postalCode: '',
    latitude: '',
    longitude: '',
    availableFromDate: '',
    availableFromTime: '',
    availableUntilDate: '',
    availableUntilTime: '',
  });

  useEffect(() => {
    loadGoogleMapsScript({ libraries: ['places'] }).then(() => setGoogleLoaded(true));
  }, []);

  useEffect(() => {
    const fetchDistricts = async () => {
      try {
        const res = await fetch('/data/istanbulDistricts.json');
        const data = await res.json();
        setIstanbulDistricts(data);
      } catch (err) {
        console.error('İlçeler yüklenemedi:', err);
      }
    };

    fetchDistricts();
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleDistrictChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedDistrict = e.target.value;

    setForm((prev) => ({
      ...prev,
      locationDistrict: selectedDistrict,
      locationNeighborhood: "", // Mahalleyi sıfırla
    }));

    const districtObj = istanbulDistricts.find((d: any) => d.district === selectedDistrict);
    if (districtObj) {
      setAvailableNeighborhoods(districtObj.neighborhoods);
    } else {
      setAvailableNeighborhoods([]);
    }
  };

  const onLoad = (autoC: google.maps.places.Autocomplete) => setAutocomplete(autoC);

  const onPlaceChanged = () => {
    if (autocomplete) {
      const place = autocomplete.getPlace();
      const addressComponents = place.address_components;
      const location = place.geometry?.location;

      if (addressComponents && location) {
        const postalCode = addressComponents.find((comp) => comp.types.includes('postal_code'))?.long_name || '';
        setForm((prev) => ({
          ...prev,
          formattedAddress: place.formatted_address || '',
          latitude: location.lat().toString(),
          longitude: location.lng().toString(),
          postalCode,
        }));
      }
    }
  };

  const handleUseCurrentLocation = async () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        try {
          const { data } = await axios.get('https://maps.googleapis.com/maps/api/geocode/json', {
            params: {
              latlng: `${lat},${lng}`,
              key: process.env.NEXT_PUBLIC_GOOGLE_GEOCODING_API_KEY,
            },
          });

          const result = data.results?.[0];
          if (result) {
            const formatted = result.formatted_address;
            setForm((prev) => ({
              ...prev,
              formattedAddress: formatted,
              latitude: lat.toString(),
              longitude: lng.toString(),
            }));
            if (addressInputRef.current) addressInputRef.current.value = formatted;
          } else toast.error('Adres bulunamadı.');
        } catch (error) {
          console.error('Konumdan adres alınamadı:', error);
          toast.error('Konumdan adres alınamadı.');
        }
      }, (error) => {
        console.error('Konum alınamadı:', error);
        toast.error('Konum alınamadı.');
      });
    } else toast.error('Tarayıcınız konum servisini desteklemiyor.');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await vehicleApi.post('/vehicles', {
        ...form,
        year: Number(form.year),
        pricePerDay: Number(form.pricePerDay),
        mileage: Number(form.mileage),
        seatCount: Number(form.seatCount),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
      }, { withCredentials: true });

      toast.success('Araç başarıyla eklendi!');
      router.push('/host/profile');
    } catch (error) {
      console.error(error);
      toast.error('Araç eklerken bir hata oluştu.');
    }
  };

  const handleMultipleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) {
      setSelectedFilesText("Dosya seçin");
      return;
    }
    
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append('files', files[i]);
    }
  
    setIsUploading(true);
  
    try {
      const { data } = await vehicleApi.post('/vehicles/upload-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        withCredentials: true,
      });
  
      const newUrls = data.imageUrls.map((img: { imageUrl: string }) => img.imageUrl);
  
      setForm((prev) => ({
        ...prev,
        imageUrls: [...prev.imageUrls, ...newUrls],
      }));
  
      if (!mainImage && newUrls.length > 0) {
        setMainImage(newUrls[0]);
      }
  
      setSelectedFilesText(`${files.length} dosya yüklendi`);
      toast.success('Görseller başarıyla yüklendi!');
    } catch (err) {
      setSelectedFilesText("Dosya seçin");
      toast.error('Görsel yüklenemedi');
    } finally {
      setIsUploading(false);
    }
  };

  const filteredImages = form.imageUrls.filter((img) => img && img !== mainImage);

  if (!googleLoaded) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Yükleniyor</h3>
          <p className="text-gray-600">Lütfen bekleyin...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Section */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
          <div className="bg-gradient-to-br from-slate-900 via-purple-900 to-indigo-900 p-8 text-white relative">
            <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-white opacity-5 rounded-full transform translate-x-32 -translate-y-32"></div>
            <div className="relative flex items-center gap-6">
              <div className="w-20 h-20 bg-gradient-to-br from-purple-400 to-indigo-500 rounded-2xl flex items-center justify-center shadow-xl">
                <Plus className="w-10 h-10 text-white" />
              </div>
              <div className="flex-1">
                <h1 className="text-3xl font-bold mb-2">Yeni Araç Ekle</h1>
                <p className="text-purple-100 text-xl">Aracınızı platforma ekleyerek kazanmaya başlayın</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form Section */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Vehicle Basic Info */}
                <div className="space-y-6">
                  <h3 className="text-xl font-semibold text-gray-900 flex items-center gap-3">
                    <Car className="w-6 h-6 text-purple-600" />
                    Araç Bilgileri
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Marka</label>
                      <input 
                        name="brand" 
                        value={form.brand} 
                        onChange={handleChange} 
                        placeholder="Marka" 
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all" 
                        required 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Model</label>
                      <input 
                        name="model" 
                        value={form.model} 
                        onChange={handleChange} 
                        placeholder="Model" 
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all" 
                        required 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Yıl</label>
                      <input 
                        name="year" 
                        type="number" 
                        value={form.year} 
                        onChange={handleChange} 
                        placeholder="Yıl" 
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all" 
                        required 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Renk</label>
                      <input 
                        name="color" 
                        value={form.color} 
                        onChange={handleChange} 
                        placeholder="Renk" 
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all" 
                        required 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Günlük Ücret (₺)</label>
                      <input 
                        name="pricePerDay" 
                        type="number" 
                        value={form.pricePerDay} 
                        onChange={handleChange} 
                        placeholder="Günlük Ücret" 
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all" 
                        required 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Kilometre</label>
                      <input 
                        name="mileage" 
                        type="number" 
                        value={form.mileage} 
                        onChange={handleChange} 
                        placeholder="Kilometre" 
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all" 
                        required 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Plaka</label>
                      <input 
                        name="vehiclePlate" 
                        value={form.vehiclePlate} 
                        onChange={(e) =>setForm({ ...form, vehiclePlate: e.target.value.replace(/\s+/g, '') })} 
                        placeholder="Plaka (örn: 34ABC123)" 
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all" 
                        required 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Koltuk Sayısı</label>
                      <input 
                        name="seatCount" 
                        type="number" 
                        value={form.seatCount} 
                        onChange={handleChange} 
                        placeholder="Koltuk Sayısı" 
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all" 
                        required 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Vites Türü</label>
                      <select 
                        name="gearType" 
                        value={form.gearType} 
                        onChange={handleChange} 
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all" 
                        required
                      >
                        <option value="">Vites Türü Seçin</option>
                        <option value="automatic">Otomatik</option>
                        <option value="manual">Manuel</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Yakıt Türü</label>
                      <select 
                        name="fuelType" 
                        value={form.fuelType} 
                        onChange={handleChange} 
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all" 
                        required
                      >
                        <option value="">Yakıt Türü Seçin</option>
                        <option value="diesel">Dizel</option>
                        <option value="gasoline">Benzin</option>
                        <option value="electric">Elektrik</option>
                        <option value="hybrid">Hibrit</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Araç Açıklaması</label>
                    <textarea 
                      name="description" 
                      value={form.description} 
                      onChange={handleChange} 
                      placeholder="Aracınızı tanıtın..." 
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all" 
                      rows={4} 
                    />
                  </div>
                </div>

                {/* Image Upload */}
                <div className="space-y-4">
                  <h3 className="text-xl font-semibold text-gray-900 flex items-center gap-3">
                    <ImageIcon className="w-6 h-6 text-purple-600" />
                    Araç Görselleri
                  </h3>
                  
                  <label className={`flex items-center justify-center px-6 py-8 border-2 border-dashed border-gray-300 rounded-xl text-gray-600 cursor-pointer hover:bg-purple-50 hover:border-purple-300 transition-all ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                    <div className="text-center">
                      <Upload className="w-8 h-8 mx-auto mb-3 text-gray-400" />
                      <span className="text-lg font-medium">
                        {selectedFilesText || "Birden fazla görsel yükleyin"}
                      </span>
                      <p className="text-sm text-gray-500 mt-1">En az 3 görsel önerilir</p>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleMultipleImageUpload}
                      className="hidden"
                      disabled={isUploading}
                    />
                  </label>
                </div>

                {/* Availability Schedule */}
                <div className="space-y-4">
                  <h3 className="text-xl font-semibold text-gray-900 flex items-center gap-3">
                    <CalendarIcon className="w-6 h-6 text-purple-600" />
                    Müsaitlik Takvimi
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="relative">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Başlangıç Tarihi</label>
                      <div
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 cursor-pointer hover:border-purple-300 transition-all"
                        onClick={() => setAvailableFromDateOpen(!availableFromDateOpen)}
                      >
                        {form.availableFromDate || "Tarih seçin"}
                      </div>
                      {availableFromDateOpen && (
                        <div className="absolute z-50 mt-2">
                          <Calendar
                            value={form.availableFromDate ? new Date(form.availableFromDate) : undefined}
                            onDateSelect={(date: Date) => {
                              setForm((prev) => ({
                                ...prev,
                                availableFromDate: date.toISOString().split("T")[0],
                              }));
                              setAvailableFromDateOpen(false);
                            }}
                          />
                        </div>
                      )}
                    </div>

                    <div className="relative">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Başlangıç Saati</label>
                      <div
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 cursor-pointer hover:border-purple-300 transition-all"
                        onClick={() => setAvailableFromTimeOpen(!availableFromTimeOpen)}
                      >
                        {form.availableFromTime || "Saat seçin"}
                      </div>
                      {availableFromTimeOpen && (
                        <div className="absolute z-50 mt-2">
                          <TimePicker
                            selectedDate={form.availableFromDate ? new Date(form.availableFromDate) : undefined}
                            value={form.availableFromTime}
                            onTimeSelect={(time: string) => {
                              setForm((prev) => ({
                                ...prev,
                                availableFromTime: time,
                              }));
                              setAvailableFromTimeOpen(false);
                            }}
                          />
                        </div>
                      )}
                    </div>

                    <div className="relative">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Bitiş Tarihi</label>
                      <div
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 cursor-pointer hover:border-purple-300 transition-all"
                        onClick={() => setAvailableUntilDateOpen(!availableUntilDateOpen)}
                      >
                        {form.availableUntilDate || "Tarih seçin"}
                      </div>
                      {availableUntilDateOpen && (
                        <div className="absolute z-50 mt-2">
                          <Calendar
                            value={form.availableUntilDate ? new Date(form.availableUntilDate) : undefined}
                            onDateSelect={(date: Date) => {
                              setForm((prev) => ({
                                ...prev,
                                availableUntilDate: date.toISOString().split("T")[0],
                              }));
                              setAvailableUntilDateOpen(false);
                            }}
                          />
                        </div>
                      )}
                    </div>

                    <div className="relative">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Bitiş Saati</label>
                      <div
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 cursor-pointer hover:border-purple-300 transition-all"
                        onClick={() => setAvailableUntilTimeOpen(!availableUntilTimeOpen)}
                      >
                        {form.availableUntilTime || "Saat seçin"}
                      </div>
                      {availableUntilTimeOpen && (
                        <div className="absolute z-50 mt-2">
                          <TimePicker
                            selectedDate={form.availableUntilDate ? new Date(form.availableUntilDate) : undefined}
                            value={form.availableUntilTime}
                            onTimeSelect={(time: string) => {
                              setForm((prev) => ({
                                ...prev,
                                availableUntilTime: time,
                              }));
                              setAvailableUntilTimeOpen(false);
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Location */}
                <div className="space-y-4">
                  <h3 className="text-xl font-semibold text-gray-900 flex items-center gap-3">
                    <MapPin className="w-6 h-6 text-purple-600" />
                    Konum Bilgileri
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Şehir</label>
                      <input 
                        name="locationCity" 
                        value="İstanbul" 
                        readOnly 
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 bg-gray-100 cursor-not-allowed" 
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">İlçe</label>
                      <select
                        name="locationDistrict"
                        value={form.locationDistrict}
                        onChange={handleDistrictChange}
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                        required
                      >
                        <option value="">İlçe Seçin</option>
                        {istanbulDistricts.map((d: any) => (
                          <option key={d.district} value={d.district}>
                            {d.district}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Mahalle</label>
                      <select
                        name="locationNeighborhood"
                        value={form.locationNeighborhood}
                        onChange={handleChange}
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                        required
                        disabled={!availableNeighborhoods.length}
                      >
                        <option value="">Mahalle Seçin</option>
                        {availableNeighborhoods.map((neighborhood) => (
                          <option key={neighborhood} value={neighborhood}>
                            {neighborhood}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Detaylı Adres</label>
                    <div className="flex gap-3">
                      <div className="flex-1">
                        <PlaceAutocompleteInput
                          onLocationSelect={(location) => {
                            setForm((prev) => ({
                              ...prev,
                              formattedAddress: location.address,
                              latitude: location.latitude.toString(),
                              longitude: location.longitude.toString(),
                              locationCity: location.city,
                              locationDistrict: location.district,
                              locationNeighborhood: location.neighborhood,
                            }));
                          }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleUseCurrentLocation}
                        className="px-4 py-3 bg-purple-100 text-purple-700 rounded-xl hover:bg-purple-200 transition-colors font-medium flex items-center gap-2"
                      >
                        <MapPin className="w-4 h-4" />
                        Konumum
                      </button>
                    </div>
                  </div>
                </div>

                <button 
                  type="submit" 
                  className="w-full px-8 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl hover:from-purple-700 hover:to-indigo-700 transition-all font-semibold text-lg shadow-lg"
                >
                  Aracı Ekle
                </button>
              </form>
            </div>
          </div>

          {/* Image Preview Section */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 sticky top-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Görsel Önizleme</h3>
              
              <div className="space-y-4">
                {/* Ana Görsel */}
                {mainImage ? (
                  <img
                    src={mainImage}
                    alt="Ana Önizleme"
                    className="w-full h-64 object-cover rounded-xl border-2 border-purple-200"
                  />
                ) : (
                  <div className="w-full h-64 bg-gray-100 rounded-xl flex items-center justify-center text-gray-500 border-2 border-dashed border-gray-300">
                    <div className="text-center">
                      <ImageIcon className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                      <p className="font-medium">Ana Görsel Önizleme</p>
                    </div>
                  </div>
                )}

                {/* Küçük Görseller */}
                <div className="grid grid-cols-2 gap-3">
                  {filteredImages.slice(0, 4).map((img, i) => (
                    <img
                      key={i}
                      src={img}
                      alt={`Önizleme ${i + 2}`}
                      className="h-24 w-full object-cover rounded-lg border border-gray-200"
                    />
                  ))}

                  {/* Placeholder'lar */}
                  {Array.from({
                    length: Math.max(0, 4 - filteredImages.slice(0, 4).length),
                  }).map((_, i) => (
                    <div
                      key={`placeholder-${i}`}
                      className="h-24 w-full bg-gray-100 rounded-lg flex items-center justify-center text-gray-400 text-xs border-2 border-dashed border-gray-300"
                    >
                      Görsel {filteredImages.length + i + 2}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
