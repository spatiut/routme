import axios from 'axios';
import api from './api'; // global api: auth/refresh için

const chatApi = axios.create({
  baseURL: process.env.NEXT_PUBLIC_CHAT_API_URL,
  withCredentials: true,
});

// 🔁 401 → refresh + retry
chatApi.interceptors.response.use(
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
        return chatApi(originalRequest);
      } catch (refreshError) {
        console.error('🔐 Chat API Refresh başarısız:', refreshError);
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Chat deletion functions
export const deleteConversation = async (bookingId: string, reason?: string) => {
  return await chatApi.post('/chat/conversation/delete', { bookingId, reason });
};

export const getArchivedConversations = async (limit = 50, offset = 0) => {
  return await chatApi.get(`/chat/admin/archived?limit=${limit}&offset=${offset}`);
};

export const restoreConversation = async (bookingId: string) => {
  return await chatApi.post(`/chat/admin/restore/${bookingId}`);
};

export const cleanupOldArchives = async (days = 365) => {
  return await chatApi.delete(`/chat/admin/cleanup?days=${days}`);
};

export default chatApi;