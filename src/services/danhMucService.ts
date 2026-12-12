import { api } from './api';

export interface DanhMucItem {
  ma_danh_muc: string;
  ma_nguoi_dung: string | null;
  ten: string;
  loai: 'THU' | 'CHI';
  bieu_tuong: string | null;
  trang_thai: 'DADUYET' | 'CHUADUYET' | 'TUCHOI';
  mau_sac?: string | null;
  ten_nguoi_dung?: string | null;
  email_nguoi_dung?: string | null;
  ngay_tao?: string;
}

export const danhMucService = {
  // GET /api/v1/danh-muc
  async layDanhSach(params?: {
    loai?: 'THU' | 'CHI';
    trang_thai?: 'DADUYET' | 'CHUADUYET' | 'TUCHOI';
    tu_khoa?: string;
  }): Promise<DanhMucItem[]> {
    const res = await api.get<DanhMucItem[]>('/danh-muc', { params });
    return res.data;
  },

  // POST /api/v1/danh-muc
  async taoDanhMuc(data: {
    ten: string;
    loai: 'THU' | 'CHI';
    bieu_tuong?: string | null;
  }): Promise<DanhMucItem> {
    const res = await api.post<DanhMucItem>('/danh-muc', data);
    return res.data;
  },

  // PATCH /api/v1/danh-muc/{ma_danh_muc}
  async capNhatDanhMuc(
    ma_danh_muc: string,
    data: { ten?: string; loai?: 'THU' | 'CHI'; bieu_tuong?: string | null }
  ): Promise<DanhMucItem> {
    const res = await api.patch<DanhMucItem>(`/danh-muc/${ma_danh_muc}`, data);
    return res.data;
  },

  // DELETE /api/v1/danh-muc/{ma_danh_muc}
  async xoaDanhMuc(ma_danh_muc: string): Promise<void> {
    await api.delete(`/danh-muc/${ma_danh_muc}`);
  },
};
