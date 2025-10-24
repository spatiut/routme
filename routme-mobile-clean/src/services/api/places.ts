// src/services/api/places.ts
import { Place } from './types';
import { env } from '../../config/env';

export const searchPlaces = async (query: string): Promise<Place[]> => {
  if (!query.trim()) return [];

  try {
    console.log('🔍 Searching places with URL:', `${env.PLACES_API_URL}/places/search?query=${encodeURIComponent(query)}`);
    
    const response = await fetch(
      `${env.PLACES_API_URL}/places/search?query=${encodeURIComponent(query)}`,
      {
        headers: {
          'Content-Type': 'application/json',
        }
      }
    );
    
    if (!response.ok) {
      console.error('❌ Response not OK:', response.status, response.statusText);
      throw new Error('Failed to search places');
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('❌ Error searching places:', error);
    return [];
  }
};

// src/services/api/places.ts
export const getPlaceDetails = async (placeId: string): Promise<Place | null> => {
  if (!placeId) return null;

  try {
    console.log('🔍 Getting place details with URL:', `${env.PLACES_API_URL}/places/details?placeId=${placeId}`);
    
    const response = await fetch(
      `${env.PLACES_API_URL}/places/details?placeId=${placeId}`,
      {
        headers: {
          'Content-Type': 'application/json',
        }
      }
    );
    
    if (!response.ok) {
      console.error('❌ Response not OK:', response.status, response.statusText);
      throw new Error('Failed to get place details');
    }

    const data = await response.json();
    console.log('✅ Place details:', data);
    return data || null;
  } catch (error) {
    console.error('❌ Error fetching place details:', error);
    return null;
  }
};