import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { store } from '../store';
import { logout, tokenRefreshed } from '../store/slices/authSlice';

type RetryableRequest = InternalAxiosRequestConfig & {
  _retry?: boolean;
  _localFallbackTried?: boolean;
};

const isLocalHostname = (hostname: string) =>
  hostname === 'localhost' ||
  hostname === '127.0.0.1' ||
  /^192\.168\.\d+\.\d+$/.test(hostname) ||
  /^10\.\d+\.\d+\.\d+$/.test(hostname);

const getBaseUrl = () => {
  // 1. Jika dijalankan di Expo Web pada localhost / jaringan lokal saat presentasi/pengujian,
  // prioritaskan backend lokal port 4000 agar tidak gagal karena Render sleep atau CORS
  if (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    isLocalHostname(window.location.hostname)
  ) {
    const envUrl = process.env.EXPO_PUBLIC_API_URL;
    if (envUrl && (envUrl.includes('localhost') || envUrl.includes('127.0.0.1') || envUrl.includes('192.168.'))) {
      return envUrl;
    }
    return `http://${window.location.hostname}:4000/api`;
  }

  // 2. Gunakan EXPO_PUBLIC_API_URL jika diset
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  // 3. Default: URL backend production
  return 'http://localhost:4000/api';
};

const BASE_URL = getBaseUrl();

export const getAssetUrl = (url?: string | null) => {
  if (!url) return null;
  if (url.startsWith('http')) return url;
  return `${BASE_URL.replace(/\/api\/?$/, '')}${url}`;
};

export { BASE_URL };

export const getToken = () => AsyncStorage.getItem('token');

// Upload file menggunakan native fetch (bukan axios) agar multipart boundary otomatis diisi
export async function uploadFormData(path: string, formData: FormData): Promise<any> {
  const token = await AsyncStorage.getItem('token');
  const url = `${BASE_URL}${path}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      // TIDAK set Content-Type - browser/RN otomatis isi boundary multipart/form-data
    },
    body: formData,
  });
  const data = await response.json();
  if (!response.ok || data?.success === false) {
    const msg = data?.error || data?.message || `Error ${response.status}`;
    throw new Error(msg);
  }
  return data;
}

export const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken() {
  const refreshToken = await AsyncStorage.getItem('refreshToken');
  if (!refreshToken) return null;

  const response = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken }, {
    headers: { 'Content-Type': 'application/json' },
    timeout: 30000,
  });

  const payload = response.data?.data || response.data;
  const accessToken = payload?.accessToken || payload?.token;
  const nextRefreshToken = payload?.refreshToken;

  if (!accessToken) return null;

  await AsyncStorage.setItem('token', accessToken);
  if (nextRefreshToken) {
    await AsyncStorage.setItem('refreshToken', nextRefreshToken);
  }

  store.dispatch(tokenRefreshed({ token: accessToken, refreshToken: nextRefreshToken }));
  return accessToken;
}

api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Jika Content-Type di-set undefined (sengaja dihapus untuk multipart upload),
    // hapus dari headers agar React Native bisa set boundary multipart/form-data otomatis.
    if (config.headers && config.headers['Content-Type'] === undefined) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequest | undefined;

    // Jika terjadi Network Error ketika mengarah ke remote URL, otomatis fallback ke backend lokal port 4000
    if (
      !error.response &&
      originalRequest &&
      !originalRequest._localFallbackTried &&
      originalRequest.baseURL &&
      !originalRequest.baseURL.includes('localhost:4000') &&
      !originalRequest.baseURL.includes('127.0.0.1:4000')
    ) {
      originalRequest._localFallbackTried = true;
      originalRequest.baseURL = 'http://localhost:4000/api';
      api.defaults.baseURL = 'http://localhost:4000/api';
      return api(originalRequest);
    }

    if (error.response?.status !== 401 || !originalRequest || originalRequest._retry) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      refreshPromise = refreshPromise || refreshAccessToken();
      const accessToken = await refreshPromise;
      refreshPromise = null;

      if (!accessToken) {
        store.dispatch(logout());
        return Promise.reject(error);
      }

      originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      refreshPromise = null;
      store.dispatch(logout());
      return Promise.reject(refreshError);
    }
  }
);
