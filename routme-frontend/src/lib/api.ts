import axios, { AxiosRequestConfig } from 'axios';

interface CustomAxiosRequestConfig extends AxiosRequestConfig {
  _retry?: boolean;
  skipAuthRefresh?: boolean;
}

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
});

api.interceptors.response.use(
  response => response,
  async error => {
    const originalRequest = error.config as CustomAxiosRequestConfig;
    if (error.response?.status === 401 &&
      !originalRequest._retry &&
      originalRequest.url !== '/auth/refresh'
    ) {
      originalRequest._retry = true;
      // Kullanıcının login durumunu kontrol et
      const loggedInFlag = localStorage.getItem('isLoggedIn');
      if (!loggedInFlag) {
        // Kullanıcı login değil, refresh token isteği yapılmadan hata döndürülür
        return Promise.reject(error);
      }
      try {
        // Kullanıcı login olmuş: refresh token ile yeni access token al
        const res = await api.post('/auth/refresh');
        const newAccessToken = res.data.data.access_token;
        // Yeni token varsa header'a ekle
        if (newAccessToken) {
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        }
        // Orijinal isteği yeni token ile tekrar gönder
        return api(originalRequest);
      } catch (refreshErr) {
        // Refresh de başarısız: oturum sonlandır
        localStorage.removeItem('isLoggedIn');
        // (Gerekirse logout endpoint’ine istek atıp durumları sıfırlayın)
        return Promise.reject(refreshErr);
      }
    }
    return Promise.reject(error);
  }
);

export default api;
