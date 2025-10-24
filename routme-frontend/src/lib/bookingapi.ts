import axios from 'axios';
import api from './api';

const bookingApi = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BOOKING_API_URL,
  withCredentials: true,
});

bookingApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as any;

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      typeof window !== 'undefined'
    ) {
      originalRequest._retry = true;

      try {
        await api.post('/auth/refresh');
        return bookingApi(originalRequest);
      } catch (refreshError) {
        console.error('🔐 Booking API Refresh başarısız:', refreshError);
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default bookingApi;
