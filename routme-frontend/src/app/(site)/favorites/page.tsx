'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import CarCard from '@/components/carcard';
import { useAuth } from '@/context/authcontext';
import { useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';

export default function FavoritesPage() {
  const { user, loading } = useAuth();
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;

    const fetchFavorites = async () => {
      try {
        const res = await api.get('/auth/favorites');
        setVehicles(res.data);
      } catch (err) {
        console.error('Favoriler alınamadı:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchFavorites();
  }, [user]);

  if (loading || isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Favoriler Yükleniyor</h3>
          <p className="text-gray-600">Lütfen bekleyin...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">❤️ Favorilerim</h1>
      {vehicles.length === 0 ? (
        <p className="text-gray-500">Henüz favori aracınız yok.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {vehicles.map((v) => (
            <CarCard
              key={v.id}
              vehicleId={v.id}
              image={v.image}
              brand={v.brand}
              model={v.model}
              year={v.year}
              pricePerDay={v.pricePerDay}
              location={v.formattedAddress || 'Bilinmeyen Lokasyon'}
              host={undefined}
              searchParams={{
                startDate: '',
                endDate: '',
                startTime: '',
                endTime: '',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}