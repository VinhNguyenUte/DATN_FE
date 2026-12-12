import { api } from './api';
import { DanhMucItem } from './danhMucService';
import { UserProfile } from './authService';

export const adminService = {
  // GET /api/v1/admin/danh-muc?trang_thai=CHUADUYET
  async layDanhSachDanhMuc(trang_thai: 'CHUADUYET' | 'DADUYET' | 'TUCHOI' = 'CHUADUYET'): Promise<{ items: DanhMucItem[]; tong: number }> {
    const res = await api.get<{ items: DanhMucItem[]; tong: number }>('/admin/danh-muc', {
      params: { trang_thai },
    });
    return res.data;
  },

  // PATCH /api/v1/admin/danh-muc/{ma_danh_muc}/duyet
  async duyetDanhMuc(ma_danh_muc: string, trang_thai: 'DADUYET' | 'TUCHOI'): Promise<DanhMucItem> {
    const res = await api.patch<DanhMucItem>(`/admin/danh-muc/${ma_danh_muc}/duyet`, {
      trang_thai,
    });
    return res.data;
  },

  // GET /api/v1/admin/nguoi-dung
  async layDanhSachNguoiDung(tu_khoa?: string): Promise<{ items: UserProfile[]; tong: number }> {
    const res = await api.get<{ items: UserProfile[]; tong: number }>('/admin/nguoi-dung', {
      params: { tu_khoa },
    });
    return res.data;
  },

  // PATCH /api/v1/admin/nguoi-dung/{ma_nguoi_dung}
  async capNhatNguoiDung(
    ma_nguoi_dung: string,
    data: {
      vai_tro?: 'QUANTRIVIEN' | 'NGUOIDUNG';
      trang_thai?: 'HOATDONG' | 'CHAN';
      goi_dich_vu?: 'MIENPHI' | 'TRAPHI';
    }
  ): Promise<UserProfile> {
    const res = await api.patch<UserProfile>(`/admin/nguoi-dung/${ma_nguoi_dung}`, data);
    return res.data;
  },
};
