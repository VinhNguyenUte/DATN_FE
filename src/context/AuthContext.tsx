import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService, UserProfile } from '../services/authService';
import {
  setAuthToken,
  clearAuthToken,
  getAuthToken,
  setOnUnauthorizedListener,
  saveBiometricSession,
} from '../services/api';

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, matKhau: string, rememberMe?: boolean) => Promise<void>;
  register: (hoTen: string, email: string, matKhau: string) => Promise<void>;
  loginWithGoogle: (payload: {
    id_token?: string;
    access_token?: string;
  }) => Promise<void>;
  loginWithBiometric: (refreshToken: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setTokenState] = useState<string | null>(getAuthToken());
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Đăng ký bộ lắng nghe khi gặp lỗi 401 Unauthorized
    setOnUnauthorizedListener(() => {
      setTokenState(null);
      setUser(null);
    });

    // Khởi tạo phiên làm việc nếu đã có token lưu trữ
    const existing = getAuthToken();
    if (existing) {
      authService
        .layThongTinToi()
        .then((u) => {
          setUser(u);
          setTokenState(existing);
        })
        .catch(() => {
          // Token cũ không còn hợp lệ -> xóa sạch
          clearAuthToken();
          setTokenState(null);
          setUser(null);
        });
    } else {
      setTokenState(null);
      setUser(null);
    }

    return () => {
      setOnUnauthorizedListener(null);
    };
  }, []);

  const refreshUser = async () => {
    try {
      if (getAuthToken()) {
        const u = await authService.layThongTinToi();
        setUser(u);
      }
    } catch (_) {
      // Bỏ qua lỗi nếu chưa đăng nhập
    }
  };

  const login = async (email: string, matKhau: string, rememberMe = true) => {
    setIsLoading(true);
    try {
      const tokens = await authService.dangNhap(email, matKhau);
      setTokenState(tokens.access_token);
      const u = await authService.layThongTinToi();
      setUser(u);
      if (rememberMe && tokens.refresh_token) {
        await saveBiometricSession(u.email, tokens.refresh_token);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (hoTen: string, email: string, matKhau: string) => {
    setIsLoading(true);
    try {
      await authService.dangKy(hoTen, email, matKhau);
      // Đăng nhập luôn sau khi đăng ký thành công
      await login(email, matKhau, true);
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async (payload: {
    id_token?: string;
    access_token?: string;
  }) => {
    setIsLoading(true);
    try {
      const tokens = await authService.dangNhapGoogle(payload);
      setTokenState(tokens.access_token);
      const u = await authService.layThongTinToi();
      setUser(u);
      if (tokens.refresh_token) {
        await saveBiometricSession(u.email, tokens.refresh_token);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithBiometric = async (refreshToken: string) => {
    setIsLoading(true);
    try {
      const tokens = await authService.lamMoiToken(refreshToken);
      setTokenState(tokens.access_token);
      const u = await authService.layThongTinToi();
      setUser(u);
      if (tokens.refresh_token) {
        await saveBiometricSession(u.email, tokens.refresh_token);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    authService.dangXuat();
    setUser(null);
    setTokenState(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        register,
        loginWithGoogle,
        loginWithBiometric,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
