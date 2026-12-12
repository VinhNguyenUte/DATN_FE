import { api } from './api';

export interface ThongKeDanhMuc {
  ma_danh_muc: string;
  ten: string;
  bieu_tuong: string | null;
  tong: number;
  ti_le: number;
}

export interface DiemXuHuong {
  ngay: string;
  thu: number;
  chi: number;
}

export interface SoSanhKyTruoc {
  tong_thu: number;
  tong_chi: number;
  thay_doi_thu_phan_tram: number | null;
  thay_doi_chi_phan_tram: number | null;
}

export interface NganSachTienDo {
  ma_ngan_sach: string;
  ten: string;
  so_tien_gioi_han: number;
  da_chi: number;
  ti_le_su_dung: number;
  canh_bao: boolean;
}

export interface TaiKhoanNganHangSummary {
  ma_tai_khoan: string;
  ten: string;
  loai: 'TIENMAT' | 'NGANHANG' | 'VIDIENTU' | 'KHAC';
  so_du: number;
  tien_te: string;
  so_tai_khoan?: string | null;
}

export interface TongQuanTaiChinh {
  tien_te: string;
  tong_so_du: number;
  tong_thu: number;
  tong_chi: number;
  chenh_lech: number;
  ti_le_tiet_kiem: number | null;
  so_giao_dich: number;
  so_voi_ky_truoc: SoSanhKyTruoc;
  chi_theo_danh_muc: ThongKeDanhMuc[];
  thu_theo_danh_muc: ThongKeDanhMuc[];
  xu_huong_theo_ngay: DiemXuHuong[];
  ngan_sach: NganSachTienDo[];
  tai_khoan: TaiKhoanNganHangSummary[];
}

export const dashboardService = {
  // GET /api/v1/dashboard/tong-quan
  async layTongQuan(params?: {
    thang?: string;
    tu_ngay?: string;
    den_ngay?: string;
    tien_te?: string;
  }): Promise<TongQuanTaiChinh> {
    const res = await api.get<TongQuanTaiChinh>('/dashboard/tong-quan', { params });
    return res.data;
  },
};
