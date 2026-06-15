import axios from 'axios';
import type { ApiResponse } from '../../shared/types';

const baseURL = '/api';

const api = axios.create({ baseURL, timeout: 15000 });

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  res => res.data,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    const data = err.response?.data;
    return Promise.reject(data || { code: -1, message: err.message });
  }
);

export const http = {
  get: <T>(url: string, params?: any) => api.get<any, ApiResponse<T>>(url, { params }),
  post: <T>(url: string, data?: any) => api.post<any, ApiResponse<T>>(url, data),
  put: <T>(url: string, data?: any) => api.put<any, ApiResponse<T>>(url, data),
  delete: <T>(url: string) => api.delete<any, ApiResponse<T>>(url)
};

export default api;
