import axios from 'axios';
import api from './api';

const vehicleApi = axios.create({
  baseURL: process.env.NEXT_PUBLIC_VEHICLE_API_URL,
  withCredentials: true,
});
vehicleApi.interceptors.response.use(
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
        return vehicleApi(originalRequest);
      } catch (refreshError) {
        console.error('🔐 Vehicle API Refresh başarısız:', refreshError);
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);
export default vehicleApi;