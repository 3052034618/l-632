import { create } from 'zustand';
import { http } from '../lib/api';
import type { User, NutritionTarget } from '../../shared/types';

interface AuthState {
  token: string | null;
  user: Omit<User, 'passwordHash'> | null;
  targets: NutritionTarget | null;
  initialized: boolean;
  login: (email: string, password: string) => Promise<any>;
  register: (payload: any) => Promise<any>;
  logout: () => void;
  fetchProfile: () => Promise<any>;
  updateProfile: (payload: any) => Promise<any>;
}

export const useAuth = create<AuthState>((set, get) => ({
  token: localStorage.getItem('token'),
  user: null,
  targets: null,
  initialized: false,
  login: async (email, password) => {
    const res = await http.post<any>('/auth/login', { email, password });
    localStorage.setItem('token', res.data.token);
    set({ token: res.data.token, user: res.data.user, targets: res.data.targets, initialized: true });
    return res;
  },
  register: async (payload) => {
    const res = await http.post<any>('/auth/register', payload);
    localStorage.setItem('token', res.data.token);
    set({ token: res.data.token, user: res.data.user, targets: res.data.targets, initialized: true });
    return res;
  },
  logout: () => {
    localStorage.removeItem('token');
    set({ token: null, user: null, targets: null });
  },
  fetchProfile: async () => {
    if (!get().token) { set({ initialized: true }); return null; }
    try {
      const res = await http.get<any>('/auth/profile');
      set({ user: res.data.user, targets: res.data.targets, initialized: true });
      return res;
    } catch (e) {
      set({ initialized: true });
      throw e;
    }
  },
  updateProfile: async (payload) => {
    const res = await http.put<any>('/auth/profile', payload);
    set({ user: res.data.user, targets: res.data.targets });
    return res;
  }
}));
