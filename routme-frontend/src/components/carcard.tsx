'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Heart } from 'lucide-react';
import api from '@/lib/api';
import { useFavorites } from '@/hooks/usefavorites';
import { useAuth } from '@/context/authcontext';
import toast from 'react-hot-toast';

type Props = {
  vehicleId: number;
  image: string;
  brand: string;
  model: string;
  year: number;
  pricePerDay: number;
  location: string;
  host?: {
    hostName: string;
    profilePhotoUrl?: string;
  };
  searchParams: {
    startDate: string;
    endDate: string;
    startTime: string;
    endTime: string;
  };
};

export default function CarCard({ vehicleId, image, brand, model, year, pricePerDay, location, host, searchParams }: Props) {
  const router = useRouter();
  const { favorites } = useFavorites();
  const [favorited, setFavorited] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    setFavorited(favorites.includes(vehicleId));
  }, [favorites, vehicleId]);

  const handleRentClick = () => {
    const query = new URLSearchParams(searchParams).toString();
    router.push(`/cars/${vehicleId}?${query}`);
  };

  const toggleFavorite = async () => {
    if (!user) {
      toast.error('Favorilere eklemek için giriş yapmalısınız.');
      return;
    }
  
    try {
      if (favorited) {
        await api.delete(`/favorites/${vehicleId}`);
        setFavorited(false);
      } else {
        await api.post(`/favorites/${vehicleId}`);
        setFavorited(true);
      }
    } catch (err) {
      console.error('Favori işlemi hatası:', err);
    }
  };

  return (
    <div className="w-full max-w-sm bg-white rounded-2xl shadow-md hover:shadow-lg transition-all overflow-hidden flex flex-col relative">
      {/* Favori butonu */}
      <button
        onClick={toggleFavorite}
        className={`absolute top-3 right-3 z-10 transition ${favorited ? 'text-red-500' : 'text-gray-300'}`}
      >
        {favorited ? (
          <Heart fill="currentColor" />
        ) : (
          <Heart fill="white" stroke="currentColor" />
        )}
      </button>

      {/* Araç görseli */}
      <div className="w-full h-[200px] relative">
        <Image
          src={image}
          alt={`${brand} ${model}`}
          fill
          className="object-cover"
          unoptimized
        />
      </div>

      {/* İçerik */}
      <div className="p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">{brand} {model} ({year})</h2>
            <p className="text-sm text-gray-600">{location}</p>
            <p className="text-indigo-600 font-medium">{pricePerDay}₺ / gün</p>
          </div>

          {host && (
            <div className="flex flex-col items-center gap-1">
              <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-indigo-500">
                <Image
                  src={host.profilePhotoUrl || '/default-avatar.png'}
                  alt="Host"
                  width={56}
                  height={56}
                  className="object-cover w-full h-full"
                />
              </div>
              <span className="text-sm font-medium text-gray-700">{host.hostName}</span>
            </div>
          )}
        </div>

        <button
          onClick={handleRentClick}
          className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition"
        >
          Kirala
        </button>
      </div>
    </div>
  );
}
