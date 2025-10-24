'use client';

import { useEffect, useRef, useState } from 'react';
import { loadGoogleMapsScript } from '@/lib/loadgooglemapsscript';
import { extractCityFromAddress, extractDistrictFromAddress, extractNeighborhoodFromAddress } from '@/utils/locationhelpers';
import { toast } from 'react-hot-toast';

type Props = {
  onLocationSelect: (location: {
    address: string;
    latitude: number;
    longitude: number;
    placeId: string;
    city: string;
    district: string;
    neighborhood: string;
  }) => void;
};

export default function PlaceAutocompleteInput({ onLocationSelect }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [inputValue, setInputValue] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [autocompleteService, setAutocompleteService] = useState<google.maps.places.AutocompleteService | null>(null);
  const [googleSuggestions, setGoogleSuggestions] = useState<google.maps.places.AutocompletePrediction[]>([]);

  const suggestedPlaces = [
    {
      address: 'Taksim Meydanı, İstanbul',
      latitude: 41.0369,
      longitude: 28.9859,
      placeId: 'taksim123',
      city: 'İstanbul',
      district: 'Beşiktaş',
      neighborhood: 'Hamidiye',
    },
    {
      address: 'Kadıköy, İstanbul',
      latitude: 40.9902,
      longitude: 29.0282,
      placeId: 'kadikoy456',
      city: 'İstanbul',
      district: 'Kadıköy',
      neighborhood: 'Hamidiye',
    },
    {
      address: 'Beşiktaş, İstanbul',
      latitude: 41.0438,
      longitude: 29.0094,
      placeId: 'besiktas789',
      city: 'İstanbul',
      district: 'Beşiktaş',
      neighborhood: 'Hamidiye',
    },
  ];

  // Script yüklenince AutocompleteService başlat
  useEffect(() => {
    loadGoogleMapsScript({ libraries: ['places'] }).then(() => {
      if ((window as any).google) {
        setAutocompleteService(new google.maps.places.AutocompleteService());
      }
    });
  }, []);

  // Input değeri değişince Google'dan öneri al
  useEffect(() => {
    if (!autocompleteService || !inputValue) {
      setGoogleSuggestions([]);
      return;
    }

    autocompleteService.getPlacePredictions(
      {
        input: inputValue,
        componentRestrictions: { country: 'tr' },
      },
      (predictions) => {
        setGoogleSuggestions(predictions || []);
      }
    );
  }, [inputValue, autocompleteService]);

  const handleSelect = (placeId: string, description: string) => {
    const geocoder = new google.maps.Geocoder();
  
    geocoder.geocode({ placeId }, (results, status) => {
      if (status === 'OK' && results && results[0]) {
        const location = results[0].geometry?.location;
        const components = results[0].address_components;
  
        const city = components?.find((c) =>
          c.types.includes('administrative_area_level_1')
        )?.long_name?.toLocaleLowerCase('tr-TR') || '';
  
        const district = components?.find((c) =>
          c.types.includes('administrative_area_level_2')
        )?.long_name?.toLocaleLowerCase('tr-TR') || '';

        let neighborhood = components?.find((c) =>
          c.types.includes('neighborhood')
        )?.long_name?.toLocaleLowerCase('tr-TR') ||
        components?.find((c) =>
          c.types.includes('sublocality_level_1')
        )?.long_name?.toLocaleLowerCase('tr-TR') ||
        components?.find((c) =>
          c.types.includes('political') &&
          !c.types.includes('administrative_area_level_1') &&
          !c.types.includes('administrative_area_level_2')
        )?.long_name?.toLocaleLowerCase('tr-TR');
        
        if (!neighborhood && description) {
          neighborhood = extractNeighborhoodFromAddress(description).toLocaleLowerCase('tr-TR');
        }
  
        if (location) {
          onLocationSelect({
            address: description,
            latitude: location.lat(),
            longitude: location.lng(),
            placeId,
            city,
            district,
            neighborhood: neighborhood || '',
          });
          setInputValue(description);
          setShowSuggestions(false);
        }
      }
    });
  };

  return (
    <div className="relative w-full max-w-[350px]">
        <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
            placeholder="Şehir, Havalimanı veya Adres"
            className="bg-white w-[36ch] px-3 py-1.5 border border-gray-200 rounded-md text-sm text-black placeholder:text-gray-500 placeholder:text-xs"
            style={{ boxShadow: 'inset 0 2px 8px rgba(0, 0, 0, 0.1)' }}
        />

        {showSuggestions && (
          <ul className="absolute z-50 w-[40ch] mt-1 bg-white rounded-md shadow-lg max-h-[300px] overflow-y-auto">

            {/* 📍 Şu anki konum seçeneği */}
            <li
              onClick={() => {
                if (!navigator.geolocation) {
                  toast.error('Tarayıcınız konum servisini desteklemiyor.');
                  return;
                }

                navigator.geolocation.getCurrentPosition(
                  (position) => {
                    const lat = position.coords.latitude;
                    const lng = position.coords.longitude;

                    const geocoder = new google.maps.Geocoder();
                    geocoder.geocode({ location: { lat, lng } }, (results, status) => {
                      if (status === 'OK' && results && results[0]) {
                        const formattedAddress = results[0].formatted_address;
                        setInputValue("📍 Şu anki konum");
                        setShowSuggestions(false);
                        onLocationSelect({
                          address: formattedAddress,
                          latitude: lat,
                          longitude: lng,
                          placeId: 'current-location',
                          city: extractCityFromAddress(formattedAddress),
                          district: extractDistrictFromAddress(formattedAddress),
                          neighborhood: extractNeighborhoodFromAddress(formattedAddress),
                        });
                      } else {
                        toast.error('Konum adresi çözümlenemedi.');
                      }
                    });
                  },
                  (error) => {
                    console.error('Konum alınamadı:', error);
                    if (error.code === error.PERMISSION_DENIED) {
                      toast.error('Konum izni reddedildi.');
                    } else if (error.code === error.POSITION_UNAVAILABLE) {
                      toast.error('Konum bilgisi kullanılamıyor.');
                    } else if (error.code === error.TIMEOUT) {
                      toast.error('Konum isteği zaman aşımına uğradı.');
                    } else {
                      toast.error('Konum alınamadı.');
                    }
                  }
                );
              }}
              className="px-4 py-2 hover:bg-indigo-100 cursor-pointer text-indigo-600 font-medium"
            >
              📍 Şu anki konumumu kullan
            </li>

            {/* Sabit öneriler veya Google sonuçları */}
            {inputValue.trim() === '' ? (
              suggestedPlaces.map((place) => (
                <li
                  key={place.placeId}
                  onClick={() => {
                    setInputValue(place.address);
                    onLocationSelect(place);
                    setShowSuggestions(false);
                  }}
                  className="px-4 py-2 hover:bg-indigo-100 cursor-pointer"
                >
                  {place.address}
                </li>
              ))
            ) : (
              googleSuggestions.map((suggestion) => (
                <li
                  key={suggestion.place_id}
                  onClick={() => handleSelect(suggestion.place_id, suggestion.description)}
                  className="px-4 py-2 hover:bg-indigo-100 cursor-pointer"
                >
                  {suggestion.description}
                </li>
              ))
            )}
          </ul>
        )}
    </div>
  );
}
