import React, { createContext, useContext, useState, useCallback } from 'react';

interface SearchFilters {
  location: string;
  pickupDate: Date;
  dropoffDate: Date;
  pickupTime: string;
  dropoffTime: string;
  latitude?: number;
  longitude?: number;
  placeId?: string;
  city?: string;
  district?: string;
  neighborhood?: string;
}

interface SearchContextType {
  filters: SearchFilters;
  setFilters: (filters: SearchFilters) => void;
  isSearching: boolean;
  setIsSearching: (isSearching: boolean) => void;
  resetFilters: () => void;
}

const SearchContext = createContext<SearchContextType | undefined>(undefined);

export const SearchProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [filters, setFilters] = useState<SearchFilters>({
    location: '',
    pickupDate: new Date(),
    dropoffDate: new Date(),
    pickupTime: '',
    dropoffTime: '',
  });

  const [isSearching, setIsSearching] = useState(false);

  const resetFilters = useCallback(() => {
    setFilters({
      location: '',
      pickupDate: new Date(),
      dropoffDate: new Date(),
      pickupTime: '',
      dropoffTime: '',
    });
    setIsSearching(false);
  }, []);

  return (
    <SearchContext.Provider
      value={{
        filters,
        setFilters,
        isSearching,
        setIsSearching,
        resetFilters,
      }}
    >
      {children}
    </SearchContext.Provider>
  );
};

export const useSearch = () => {
  const context = useContext(SearchContext);
  if (context === undefined) {
    throw new Error('useSearch must be used within a SearchProvider');
  }
  return context;
}; 