import axios from 'axios';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// Đường dẫn Cloudflare Tunnel (HTTPS an toàn) giúp điện thoại kết nối Backend
// xuyên qua mọi mạng (4G, Wi-Fi quán cafe bật AP Isolation, v.v.):
export const CLOUDFLARE_TUNNEL_URL = 'https://dodge-hayes-encourages-risks.trycloudflare.com/api/v1';

const COMPUTER_LAN_IP = '10.0.1.149';
export const API_BASE_URL =
  Platform.OS === 'web' ? 'http://localhost:8000/api/v1' : CLOUDFLARE_TUNNEL_URL;

let activeBaseUrl = API_BASE_URL;

export const getApiBaseUrl = () => activeBaseUrl;

export const setApiBaseUrl = (newUrl: string) => {
  let cleaned = newUrl.trim().replace(/\/+$/, '');
  if (!cleaned.startsWith('http://') && !cleaned.startsWith('https://')) {
    cleaned = `http://${cleaned}`;
  }
  if (!cleaned.endsWith('/api/v1')) {
    cleaned = `${cleaned}/api/v1`;
  }
  activeBaseUrl = cleaned;
  api.defaults.baseURL = cleaned;
};

const STORAGE_KEY_TOKEN = 'finai_access_token';
const STORAGE_KEY_REFRESH = 'finai_refresh_token';

let currentAccessToken: string | null = null;
let currentRefreshToken: string | null = null;
let unauthorizedListener: (() => void) | null = null;

// Khôi phục token từ localStorage nếu đang chạy trên nền Web
if (typeof window !== 'undefined' && window.localStorage) {
  try {
    currentAccessToken = window.localStorage.getItem(STORAGE_KEY_TOKEN);
    currentRefreshToken = window.localStorage.getItem(STORAGE_KEY_REFRESH);
  } catch (_) {}
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Cài đặt header mặc định nếu đã có token khôi phục
if (currentAccessToken) {
  api.defaults.headers.common['Authorization'] = `Bearer ${currentAccessToken}`;
}

export const setOnUnauthorizedListener = (listener: (() => void) | null) => {
  unauthorizedListener = listener;
};

export const setAuthToken = (token: string | null, refreshToken: string | null = null) => {
  currentAccessToken = token;
  if (refreshToken) currentRefreshToken = refreshToken;

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      if (token) {
        window.localStorage.setItem(STORAGE_KEY_TOKEN, token);
      } else {
        window.localStorage.removeItem(STORAGE_KEY_TOKEN);
      }
      if (refreshToken) {
        window.localStorage.setItem(STORAGE_KEY_REFRESH, refreshToken);
      } else {
        window.localStorage.removeItem(STORAGE_KEY_REFRESH);
      }
    } catch (_) {}
  }

  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common['Authorization'];
  }
};

export const getAuthToken = () => currentAccessToken;
export const getRefreshToken = () => currentRefreshToken;

export const clearAuthToken = () => {
  currentAccessToken = null;
  currentRefreshToken = null;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(STORAGE_KEY_TOKEN);
      window.localStorage.removeItem(STORAGE_KEY_REFRESH);
    } catch (_) {}
  }
  delete api.defaults.headers.common['Authorization'];
};

// Response Interceptor: xử lý 401 Unauthorized & chuẩn hóa thông báo lỗi
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Khi token hết hạn hoặc không hợp lệ, tự động xóa token và chuyển về màn hình Login
      clearAuthToken();
      if (unauthorizedListener) {
        unauthorizedListener();
      }
    }

    let message = 'Lỗi kết nối máy chủ';
    if (error.response) {
      const data = error.response.data;
      if (typeof data?.detail === 'string') {
        message = data.detail;
      } else if (Array.isArray(data?.detail) && data.detail[0]?.msg) {
        message = data.detail[0].msg;
      } else if (data?.message) {
        message = data.message;
      } else {
        message = `Lỗi ${error.response.status}: Yêu cầu thất bại`;
      }
    } else if (error.request) {
      message = 'Không thể kết nối tới máy chủ backend. Vui lòng kiểm tra server.';
    }
    const err = new Error(message) as Error & { code?: string; status?: number };
    err.code = error.response?.data?.code;
    err.status = error.response?.status;
    return Promise.reject(err);
  }
);

const BIO_KEY_EMAIL = 'finai_bio_email';
const BIO_KEY_REFRESH = 'finai_bio_refresh';

export const saveBiometricSession = async (email: string, refreshToken: string) => {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(BIO_KEY_EMAIL, email);
        window.localStorage.setItem(BIO_KEY_REFRESH, refreshToken);
      }
      return;
    }
    await SecureStore.setItemAsync(BIO_KEY_EMAIL, email);
    await SecureStore.setItemAsync(BIO_KEY_REFRESH, refreshToken);
  } catch (_) {}
};

export const getBiometricSession = async (): Promise<{ email: string; refreshToken: string } | null> => {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        const email = window.localStorage.getItem(BIO_KEY_EMAIL);
        const refreshToken = window.localStorage.getItem(BIO_KEY_REFRESH);
        if (email && refreshToken) return { email, refreshToken };
      }
      return null;
    }
    const email = await SecureStore.getItemAsync(BIO_KEY_EMAIL);
    const refreshToken = await SecureStore.getItemAsync(BIO_KEY_REFRESH);
    if (email && refreshToken) return { email, refreshToken };
    return null;
  } catch (_) {
    return null;
  }
};

export const clearBiometricSession = async () => {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(BIO_KEY_EMAIL);
        window.localStorage.removeItem(BIO_KEY_REFRESH);
      }
      return;
    }
    await SecureStore.deleteItemAsync(BIO_KEY_EMAIL);
    await SecureStore.deleteItemAsync(BIO_KEY_REFRESH);
  } catch (_) {}
};
