/**
 * Utility functions for handling Türkiye timezone (UTC+3)
 */

/**
 * Format a date to YYYY-MM-DD format using Türkiye timezone (UTC+3)
 * @param date - The date to format
 * @returns Formatted date string in YYYY-MM-DD format
 */
export const formatDateToTurkeyTimezone = (date: Date): string => {
  // Create a new date object in Türkiye timezone (UTC+3)
  const turkeyDate = new Date(date.getTime() + (3 * 60 * 60 * 1000)); // Add 3 hours for UTC+3
  const year = turkeyDate.getUTCFullYear();
  const month = String(turkeyDate.getUTCMonth() + 1).padStart(2, '0');
  const day = String(turkeyDate.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Create a date object in Türkiye timezone (UTC+3)
 * @param dateString - Date string in YYYY-MM-DD format
 * @returns Date object adjusted for Türkiye timezone
 */
export const createTurkeyDate = (dateString: string): Date => {
  const [year, month, day] = dateString.split('-').map(Number);
  // Create date in Türkiye timezone by subtracting 3 hours to get the correct local time
  return new Date(Date.UTC(year, month - 1, day) - (3 * 60 * 60 * 1000));
};

/**
 * Get current date in Türkiye timezone (UTC+3)
 * @returns Current date in Türkiye timezone
 */
export const getCurrentTurkeyDate = (): Date => {
  return new Date(Date.now() + (3 * 60 * 60 * 1000));
};

/**
 * Format date for display in Türkiye locale
 * @param date - The date to format
 * @returns Formatted date string for display
 */
export const formatDateForDisplay = (date: Date): string => {
  return date.toLocaleDateString('tr-TR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Europe/Istanbul'
  });
}; 