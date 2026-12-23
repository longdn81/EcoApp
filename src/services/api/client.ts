import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { useAppStore } from '@/stores/useAppStore';

function resolveApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }

  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0]?.trim();
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:3000/api`;
    }
  }

  return Platform.OS === 'android'
    ? 'http://10.0.2.2:3000/api'
    : 'http://localhost:3000/api';
}

export const API_BASE_URL = resolveApiBaseUrl();

export function getAuthHeaders(): Record<string, string> {
  const token = useAppStore.getState().authToken;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type ApiRequestBody =
  | BodyInit
  | Record<string, unknown>
  | unknown[]
  | null
  | undefined;

export type ApiRequestOptions = Omit<RequestInit, 'body'> & {
  body?: ApiRequestBody;
  params?: Record<string, string | number | boolean | undefined>;
};

function buildUrl(endpoint: string, params?: Record<string, string | number | boolean | undefined>) {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  if (!params) {
    return `${API_BASE_URL}${cleanEndpoint}`;
  }

  const search = new URLSearchParams(
    Object.entries(params)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => [key, String(value)]),
  );

  return `${API_BASE_URL}${cleanEndpoint}?${search.toString()}`;
}

function extractErrorMessage(raw: string, status: number): string {
  if (!raw) return `Yêu cầu thất bại (HTTP ${status})`;
  try {
    const parsed = JSON.parse(raw) as {
      error?: unknown;
      message?: unknown;
    };
    if (typeof parsed.error === 'string' && !parsed.error.trim().startsWith('{')) {
      return parsed.error;
    }
    if (
      typeof parsed.error === 'object' &&
      parsed.error !== null &&
      'message' in parsed.error &&
      typeof parsed.error.message === 'string'
    ) {
      return status === 503 || status === 429
        ? 'Dịch vụ AI đang tạm bận. Vui lòng thử lại sau ít giây.'
        : parsed.error.message;
    }
    if (typeof parsed.message === 'string' && !parsed.message.trim().startsWith('{')) {
      return parsed.message;
    }
  } catch {
    // plain text body
  }
  if (raw.trim().startsWith('{') || raw.trim().startsWith('<')) {
    return status === 503 || status === 429
      ? 'Dịch vụ AI đang tạm bận. Vui lòng thử lại sau ít giây.'
      : `Máy chủ gặp sự cố (HTTP ${status}). Vui lòng thử lại sau.`;
  }
  return raw;
}

async function request<T>(endpoint: string, options: ApiRequestOptions = {}): Promise<T> {
  const { params, headers, body, ...rest } = options;
  const url = buildUrl(endpoint, params);

  const normalizedBody =
    body === undefined || body === null
      ? undefined
      : typeof body === 'string' || body instanceof FormData || body instanceof URLSearchParams || body instanceof Blob || body instanceof ArrayBuffer || ArrayBuffer.isView(body)
        ? (body as BodyInit)
        : (JSON.stringify(body) as BodyInit);

  const response = await fetch(url, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...(headers ?? {}),
    },
    body: normalizedBody,
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(extractErrorMessage(errorBody, response.status));
  }

  const contentType = response.headers.get('content-type') ?? '';

  if (contentType.includes('application/json')) {
    return (await response.json()) as T;
  }

  return (await response.text()) as T;
}

export const apiClient = {
  get: <T>(endpoint: string, params?: Record<string, string | number | boolean | undefined>) =>
    request<T>(endpoint, { method: 'GET', params }),
  post: <T>(endpoint: string, body?: ApiRequestBody) => request<T>(endpoint, { method: 'POST', body }),
  put: <T>(endpoint: string, body?: ApiRequestBody) => request<T>(endpoint, { method: 'PUT', body }),
  patch: <T>(endpoint: string, body?: ApiRequestBody) => request<T>(endpoint, { method: 'PATCH', body }),
  delete: <T>(endpoint: string) => request<T>(endpoint, { method: 'DELETE' }),
};

export type ApiClient = typeof apiClient;
