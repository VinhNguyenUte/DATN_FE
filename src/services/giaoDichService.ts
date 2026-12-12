import { api } from './api';

export interface ChiTietGiaoDich {
  ma_chi_tiet_gd?: string;
  ma_danh_muc: string;
  ten_mat_hang: string;
  so_luong: number;
  don_gia: number;
  thanh_tien?: number;
}

export interface GiaoDichItem {
  ma_giao_dich: string;
  ma_nguoi_dung: string;
  ma_vi: string;
  ngay_giao_dich: string;
  ghi_chu: string;
  chi_tiets: ChiTietGiaoDich[];
  tong_tien: number;
}

export interface GiaoDichFilter {
  tu_ngay?: string;
  den_ngay?: string;
  ma_vi?: string;
  ma_danh_muc?: string;
  loai?: 'THU' | 'CHI';
  tu_khoa?: string;
  trang?: number;
  kich_thuoc?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  tong: number;
  trang: number;
  kich_thuoc: number;
}

export const giaoDichService = {
  // GET /api/v1/giao-dich
  async layDanhSach(filter?: GiaoDichFilter): Promise<PaginatedResult<GiaoDichItem>> {
    const res = await api.get<PaginatedResult<GiaoDichItem>>('/giao-dich', { params: filter });
    return res.data;
  },

  // GET /api/v1/giao-dich/{ma_giao_dich}
  async layChiTiet(ma_giao_dich: string): Promise<GiaoDichItem> {
    const res = await api.get<GiaoDichItem>(`/giao-dich/${ma_giao_dich}`);
    return res.data;
  },

  // POST /api/v1/giao-dich
  async taoGiaoDich(data: {
    ma_vi: string;
    ngay_giao_dich?: string;
    ghi_chu?: string;
    chi_tiets: {
      ma_danh_muc: string;
      ten_mat_hang: string;
      so_luong?: number;
      don_gia: number;
    }[];
  }): Promise<GiaoDichItem> {
    const res = await api.post<GiaoDichItem>('/giao-dich', data);
    return res.data;
  },

  // PATCH /api/v1/giao-dich/{ma_giao_dich}
  async capNhatGiaoDich(
    ma_giao_dich: string,
    data: Partial<{
      ma_vi: string;
      ngay_giao_dich: string;
      ghi_chu: string;
      chi_tiets: {
        ma_danh_muc: string;
        ten_mat_hang: string;
        so_luong?: number;
        don_gia: number;
      }[];
    }>
  ): Promise<GiaoDichItem> {
    const res = await api.patch<GiaoDichItem>(`/giao-dich/${ma_giao_dich}`, data);
    return res.data;
  },

  // DELETE /api/v1/giao-dich/{ma_giao_dich}
  async xoaGiaoDich(ma_giao_dich: string): Promise<void> {
    await api.delete(`/giao-dich/${ma_giao_dich}`);
  },
};
