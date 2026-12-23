import { apiClient } from '@/services/api/client';
import { useAppStore } from '@/stores/useAppStore';

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface RegisterPayload extends AuthCredentials {
  name: string;
  address?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  phone?: string;
  address?: string;
  avatar?: string;
  ecoPoints?: number;
}

export interface AuthSession {
  user: AuthUser;
  token: string;
}

export const authRepository = {
  async login(credentials: AuthCredentials): Promise<AuthSession> {
    try {
      return await apiClient.post<AuthSession>('/auth/login', {
        email: credentials.email.trim(),
        password: credentials.password,
      });
    } catch (error) {
      console.error('[authRepository.login] failed:', error);
      throw error;
    }
  },

  async register(payload: RegisterPayload): Promise<AuthSession> {
    try {
      return await apiClient.post<AuthSession>('/auth/register', {
        name: payload.name.trim(),
        email: payload.email.trim(),
        password: payload.password,
        address: payload.address?.trim() ?? '',
      });
    } catch (error) {
      console.error('[authRepository.register] failed:', error);
      throw error;
    }
  },

  async getMe(): Promise<{ user: AuthUser }> {
    try {
      return await apiClient.get<{ user: AuthUser }>('/auth/me');
    } catch (error) {
      console.error('[authRepository.getMe] failed:', error);
      throw error;
    }
  },

  async updateProfile(payload: {
    name?: string;
    phone?: string;
    address?: string;
    avatar?: string;
  }): Promise<{ user: AuthUser }> {
    try {
      return await apiClient.patch<{ user: AuthUser }>('/auth/profile', payload);
    } catch (error) {
      console.error('[authRepository.updateProfile] failed:', error);
      throw error;
    }
  },

  async logout(): Promise<void> {
    useAppStore.getState().clearAuthSession();
  },
};
