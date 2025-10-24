import axios from 'axios';
import api from './api';

const notificationApi = axios.create({
  baseURL: process.env.NEXT_PUBLIC_NOTIFICATION_API_URL || 'http://localhost:4013/api',
  withCredentials: true,
});

notificationApi.interceptors.response.use(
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
        return notificationApi(originalRequest);
      } catch (refreshError) {
        console.error('🔐 Notification API Refresh başarısız:', refreshError);
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default notificationApi; 