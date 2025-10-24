// hooks/useFavorites.ts
'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';

export function useFavorites() {
  const [favorites, setFavorites] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFavorites = async () => {
      try {
        const res = await api.get('/auth/favorites');
        const ids = res.data?.map((v: any) => v.id || v.vehicleId) || [];
        setFavorites(ids);
      } catch (err) {
        console.error('Favoriler yüklenemedi:', err);
        setFavorites([]);
      } finally {
        setLoading(false);
      }
    };

    fetchFavorites();
  }, []);

  return { favorites, loading };
}