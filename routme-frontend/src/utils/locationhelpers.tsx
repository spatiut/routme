export function extractCityFromAddress(address: string): string {
    const cleaned = address.replaceAll('/', ',');
    const parts = cleaned.split(',').map(p => p.trim().toLocaleLowerCase('tr-TR'));
  
    const filteredParts = parts.filter(p => p !== 'türkiye');
  
    if (filteredParts.length === 1) {
        return filteredParts[0];
    }
  
    if (filteredParts.length >= 2) {
        return filteredParts[filteredParts.length - 1];
    }
  
    return 'bilinmiyor';
}

export function extractDistrictFromAddress(address: string): string {
    const cleaned = address.replaceAll('/', ',');
    const parts = cleaned.split(',').map(p => p.trim().toLocaleLowerCase('tr-TR'));
    const filteredParts = parts.filter(p => p !== 'türkiye');
  
    const istanbulIndex = filteredParts.lastIndexOf('istanbul');
    if (istanbulIndex > 0) {
      const maybeDistrict = filteredParts[istanbulIndex - 1];
      if (maybeDistrict) return maybeDistrict;
    }
  
    if (filteredParts.length >= 2) {
      return filteredParts[filteredParts.length - 2];
    }
  
    return 'bilinmiyor';
}

export function extractNeighborhoodFromAddress(address: string): string {
  const cleaned = address.replaceAll('/', ',');
  const parts = cleaned.split(',').map(p => p.trim().toLocaleLowerCase('tr-TR'));

  const filteredParts = parts.filter(p => p !== 'türkiye');

  if (filteredParts.length === 0) {
    return 'bilinmiyor';
  }

  if (filteredParts.length >= 2) {
    if (filteredParts[0].length > 20) {
      return filteredParts[1];
    }

    return filteredParts[0];
  }

  return filteredParts[0];
}