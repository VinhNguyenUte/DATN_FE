import { api, setAuthToken, clearAuthToken } from './api';

export interface UserProfile {
  ma_nguoi_dung: string;
  email: string;
  ho_ten: string;
  anh_dai_dien?: string | null;
  vai_tro: 'QUANTRIVIEN' | 'NGUOIDUNG';
  trang_thai: 'HOATDONG' | 'CHAN';
  goi_dich_vu: 'MIENPHI' | 'TRAPHI';
  ngay_tao: string;
  ngay_cap_nhat: string;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export const authService = {
  // POST /api/v1/auth/dang-nhap
  async dangNhap(email: string, mat_khau: string): Promise<AuthTokens> {
    const res = await api.post<AuthTokens>('/auth/dang-nhap', { email, mat_khau });
    setAuthToken(res.data.access_token, res.data.refresh_token);
    return res.data;
  },

  // POST /api/v1/auth/dang-ky
  async dangKy(ho_ten: string, email: string, mat_khau: string): Promise<UserProfile> {
    const res = await api.post<UserProfile>('/auth/dang-ky', {
      ho_ten,
      email,
      mat_khau,
    });
    return res.data;
  },

  // POST /api/v1/auth/lam-moi
  async lamMoiToken(refresh_token: string): Promise<AuthTokens> {
    const res = await api.post<AuthTokens>('/auth/lam-moi', { refresh_token });
    setAuthToken(res.data.access_token, res.data.refresh_token);
    return res.data;
  },

  // POST /api/v1/auth/quen-mat-khau
  async quenMatKhau(email: string): Promise<{ thong_bao: string; otp_demo?: string }> {
    const res = await api.post<{ thong_bao: string; otp_demo?: string }>('/auth/quen-mat-khau', {
      email,
    });
    return res.data;
  },

  // POST /api/v1/auth/dat-lai-mat-khau
  async datLaiMatKhau(
    email: string,
    ma_otp: string,
    mat_khau_moi: string
  ): Promise<{ thong_bao: string }> {
    const res = await api.post<{ thong_bao: string }>('/auth/dat-lai-mat-khau', {
      email,
      ma_otp,
      mat_khau_moi,
    });
    return res.data;
  },

  // POST /api/v1/auth/google
  async dangNhapGoogle(payload: {
    id_token?: string;
    access_token?: string;
  }): Promise<AuthTokens> {
    const res = await api.post<AuthTokens>('/auth/google', payload);
    setAuthToken(res.data.access_token, res.data.refresh_token);
    return res.data;
  },

  // GET /api/v1/nguoi-dung/toi
  async layThongTinToi(): Promise<UserProfile> {
    const res = await api.get<UserProfile>('/nguoi-dung/toi');
    return res.data;
  },

  // POST /api/v1/nguoi-dung/toi/doi-mat-khau
  async doiMatKhau(mat_khau_cu: string, mat_khau_moi: string): Promise<void> {
    await api.post('/nguoi-dung/toi/doi-mat-khau', {
      mat_khau_cu,
      mat_khau_moi,
    });
  },

  // PATCH /api/v1/nguoi-dung/toi
  async capNhatHoSo(data: { ho_ten?: string; anh_dai_dien?: string }): Promise<UserProfile> {
    const res = await api.patch<UserProfile>('/nguoi-dung/toi', data);
    return res.data;
  },

  // POST /api/v1/nguoi-dung/toi/nang-cap-pro
  async nangCapPro(): Promise<UserProfile> {
    const res = await api.post<UserProfile>('/nguoi-dung/toi/nang-cap-pro');
    return res.data;
  },

  // Đăng xuất
  dangXuat() {
    clearAuthToken();
  },
};
