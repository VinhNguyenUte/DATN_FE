import { api } from './api';

export type LoaiTaiKhoanEnum = 'NGANHANG' | 'VIDIENTU' | 'THETINDUNG';

export interface TaiKhoanItem {
  ma_vi: string;
  ma_nguoi_dung: string;
  ten: string;
  loai: LoaiTaiKhoanEnum;
  so_du: number;
  tien_te: string;
  ngay_tao: string;
}

export const taiKhoanService = {
  // GET /api/v1/tai-khoan
  async layDanhSachVi(): Promise<TaiKhoanItem[]> {
    const res = await api.get<TaiKhoanItem[]>('/tai-khoan');
    return res.data;
  },

  // POST /api/v1/tai-khoan
  async taoVi(data: {
    ten: string;
    loai: LoaiTaiKhoanEnum;
    so_du?: number;
    tien_te?: string;
  }): Promise<TaiKhoanItem> {
    const res = await api.post<TaiKhoanItem>('/tai-khoan', {
      tien_te: 'VND',
      so_du: 0,
      ...data,
    });
    return res.data;
  },

  // GET /api/v1/tai-khoan/{ma_vi}
  async layChiTietVi(ma_vi: string): Promise<TaiKhoanItem> {
    const res = await api.get<TaiKhoanItem>(`/tai-khoan/${ma_vi}`);
    return res.data;
  },

  // PATCH /api/v1/tai-khoan/{ma_vi}
  async capNhatVi(
    ma_vi: string,
    data: Partial<{
      ten: string;
      loai: LoaiTaiKhoanEnum;
      so_du: number;
    }>
  ): Promise<TaiKhoanItem> {
    const res = await api.patch<TaiKhoanItem>(`/tai-khoan/${ma_vi}`, data);
    return res.data;
  },

  // DELETE /api/v1/tai-khoan/{ma_vi}
  async xoaVi(ma_vi: string): Promise<void> {
    await api.delete(`/tai-khoan/${ma_vi}`);
  },
};
