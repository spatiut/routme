import { useState, useCallback, useRef } from 'react';
import { Place } from '../services/api/types';
import { searchPlaces as apiSearchPlaces } from '../services/api/places';
import { logger } from '@/services/logger';

export const usePlaces = () => {
  const [suggestions, setSuggestions] = useState<Place[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const searchPlaces = useCallback(async (query: string) => {
    if (!query.trim()) {
      setSuggestions([]);
      return;
    }

    // Clear any existing timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Set a new timer
    debounceTimerRef.current = setTimeout(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const results = await apiSearchPlaces(query);
      logger.info('🔍 API Results:', results);
      setSuggestions(results);
    } catch (error) {
      console.error('Error searching places:', error);
      setError('Konum araması sırasında bir hata oluştu');
      setSuggestions([]);
    } finally {
      setIsLoading(false);
    }
    }, 500); // Wait for 500ms after the last keystroke
  }, []);

  const clearSuggestions = useCallback(() => {
    setSuggestions([]);
    setError(null);
  }, []);

  return {
    suggestions,
    isLoading,
    error,
    searchPlaces,
    clearSuggestions,
  };
}; 