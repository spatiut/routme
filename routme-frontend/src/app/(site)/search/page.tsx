'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import vehicleApi from '@/lib/vehicleapi';
import CarCard from '@/components/carcard';
import { extractCityFromAddress, extractDistrictFromAddress, extractNeighborhoodFromAddress } from '@/utils/locationhelpers';
import { Car } from 'lucide-react';

interface Vehicle {
  id: number;
  brand: string;
  model: string;
  year: number;
  color: string;
  pricePerDay: number;
  locationCity: string;
  locationDistrict: string;
  locationNeighborhood: string;
  formattedAddress: string;
  latitude: number;
  longitude: number;
  imageUrls: string[];
  host: {
    hostName: string;
    profilePhotoUrl?: string;
  };
}

export default function SearchPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const filterModalRef = useRef<HTMLDivElement>(null);

  // Modal filtre state
  const [filters, setFilters] = useState({
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    seatCount: searchParams.get('seatCount') || '',
    gearType: searchParams.get('gearType') || '',
    fuelType: searchParams.get('fuelType') || '',
  });

  const pickupDate = searchParams.get('pickupDate') || '';
  const pickupTime = searchParams.get('pickupTime') || '';
  const dropoffDate = searchParams.get('dropoffDate') || '';
  const dropoffTime = searchParams.get('dropoffTime') || '';

  useEffect(() => {
    const fetchVehicles = async () => {
      try {
        const address = searchParams.get('address');
        const latitude = searchParams.get('lat');
        const longitude = searchParams.get('lng');
        const placeId = searchParams.get('placeId');

        let userCity = null;
        let userDistrict = null;
        let userNeighborhood = null;

        if (address) {
          userCity = extractCityFromAddress(address);
          userDistrict = extractDistrictFromAddress(address);
          userNeighborhood = extractNeighborhoodFromAddress(address);
        }

        const params: any = {
          pickupDate,
          pickupTime,
          dropoffDate,
          dropoffTime,
          ...Object.fromEntries(searchParams.entries()),
        };

        if (placeId === 'current-location' && latitude && longitude) {
          params.placeId = placeId;
          params.latitude = latitude;
          params.longitude = longitude;
        } else {
          if (userCity) params.city = userCity;
          if (userDistrict) params.district = userDistrict;
          if (userNeighborhood) params.neighborhood = userNeighborhood;
          if (latitude) params.lat = latitude;
          if (longitude) params.lng = longitude;
        }

        const res = await vehicleApi.get('/vehicles/search', { params });
        setVehicles(res.data);
      } catch (error) {
        console.error('Araçlar alınamadı:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchVehicles();
  }, [searchParams]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
          filterModalRef.current &&
          !filterModalRef.current.contains(event.target as Node)
      ) {
          setFilterModalOpen(false);
      }
      };

      document.addEventListener('mousedown', handleClickOutside);
      return () => {
          document.removeEventListener('mousedown', handleClickOutside);
      };
  }, []);

  const handleFilterApply = () => {
    const params = new URLSearchParams(window.location.search);
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, value);
      else params.delete(key);
    });
    router.push(`/search?${params.toString()}`);
    setFilterModalOpen(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Araçlar Aranıyor</h3>
          <p className="text-gray-600">Lütfen bekleyin...</p>
        </div>
      </div>
    );
  }

  if (vehicles.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Car className="w-8 h-8 text-gray-400" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Araç Bulunamadı</h2>
          <p className="text-gray-600">Üzgünüz, bu kriterlere uygun araç bulunamadı.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex justify-start">
        <button
          onClick={() => setFilterModalOpen(true)}
          className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
        >
          🔍 Filtrele
        </button>
      </div>

      {/* Modal */}
      {filterModalOpen && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm h-full flex justify-center items-center z-50">
          <div ref={filterModalRef} className="bg-white rounded-lg p-6 w-full max-w-md shadow-lg">
            <h2 className="text-lg font-semibold mb-4">Filtrele</h2>
            <div className="grid grid-cols-1 gap-4">
              <input
                type="number"
                placeholder="Min Fiyat"
                value={filters.minPrice}
                onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                className="border rounded px-3 py-2"
              />
              <input
                type="number"
                placeholder="Max Fiyat"
                value={filters.maxPrice}
                onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                className="border rounded px-3 py-2"
              />
              <select
                value={filters.seatCount}
                onChange={(e) => setFilters({ ...filters, seatCount: e.target.value })}
                className="border rounded px-3 py-2"
              >
                <option value="">Koltuk</option>
                <option value="2">2</option>
                <option value="4">4</option>
                <option value="5">5</option>
                <option value="7">7+</option>
              </select>
              <select
                value={filters.gearType}
                onChange={(e) => setFilters({ ...filters, gearType: e.target.value })}
                className="border rounded px-3 py-2"
              >
                <option value="">Vites</option>
                <option value="manual">Düz</option>
                <option value="automatic">Otomatik</option>
              </select>
              <select
                value={filters.fuelType}
                onChange={(e) => setFilters({ ...filters, fuelType: e.target.value })}
                className="border rounded px-3 py-2"
              >
                <option value="">Yakıt</option>
                <option value="gasoline">Benzin</option>
                <option value="diesel">Dizel</option>
              </select>
              <button
                onClick={handleFilterApply}
                className="w-full py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
              >
                Ara
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sonuç varsa kartlar, yoksa uyarı */}
      {loading ? (
        <div className="text-center py-16">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Araçlar Yükleniyor</h3>
          <p className="text-gray-600">Lütfen bekleyin...</p>
        </div>
      ) : vehicles.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Car className="w-8 h-8 text-gray-400" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Araç Bulunamadı</h2>
          <p className="text-gray-600">Üzgünüz, bu kriterlere uygun araç bulunamadı.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {vehicles.map((vehicle) => (
            <CarCard
              key={vehicle.id}
              vehicleId={vehicle.id}
              image={
                vehicle.imageUrls?.[0]?.startsWith('http')
                  ? vehicle.imageUrls[0]
                  : '/default-car.png'
              }
              brand={vehicle.brand}
              model={vehicle.model}
              year={vehicle.year}
              host={vehicle.host}
              pricePerDay={vehicle.pricePerDay}
              location={`${vehicle.locationDistrict}, ${vehicle.locationCity}`}
              searchParams={{
                startDate: pickupDate || '',
                endDate: dropoffDate || '',
                startTime: pickupTime || '',
                endTime: dropoffTime || '',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}