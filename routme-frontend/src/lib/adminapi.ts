import axios from 'axios';

const adminApi = axios.create({
  baseURL: process.env.NEXT_PUBLIC_ADMIN_API_URL || 'http://localhost:4100/api',
  withCredentials: true,
});

adminApi.interceptors.response.use(
  response => response,
  async error => {
    // Admin oturumu için refresh token yok, 401 durumunda logout
    if (error.response?.status === 401) {
      localStorage.removeItem('isAdminLoggedIn');
      // İsteğe bağlı olarak logout yönlendirmesi yapılabilir
    }
    return Promise.reject(error);
  }
);

export default adminApi;