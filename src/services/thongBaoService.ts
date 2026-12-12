import { api } from './api';

export interface ThongBaoItem {
  ma_thong_bao: string;
  ma_nguoi_dung: string;
  tieu_de: string;
  noi_dung: string;
  loai: 'VUOTHANMUC' | 'NGUYCOTHAMHUT' | 'HETHONG';
  da_xem: boolean;
  ngay_tao: string;
}

export const thongBaoService = {
  // GET /api/v1/thong-bao
  async layDanhSach(da_xem?: boolean): Promise<{ items: ThongBaoItem[]; tong: number }> {
    const res = await api.get<{ items: ThongBaoItem[]; tong: number }>('/thong-bao', {
      params: { da_xem },
    });
    return res.data;
  },

  // GET /api/v1/thong-bao/chua-doc/so-luong
  async laySoLuongChuaDoc(): Promise<number> {
    const res = await api.get<{ so_luong: number }>('/thong-bao/chua-doc/so-luong');
    return res.data.so_luong;
  },

  // POST /api/v1/thong-bao/danh-dau-tat-ca-da-doc
  async danhDauTatCaDaDoc(): Promise<number> {
    const res = await api.post<{ da_cap_nhat: number }>('/thong-bao/danh-dau-tat-ca-da-doc');
    return res.data.da_cap_nhat;
  },

  // PATCH /api/v1/thong-bao/{ma_thong_bao}
  async danhDauDaDoc(ma_thong_bao: string, da_xem: boolean = true): Promise<ThongBaoItem> {
    const res = await api.patch<ThongBaoItem>(`/thong-bao/${ma_thong_bao}`, { da_xem });
    return res.data;
  },

  // DELETE /api/v1/thong-bao/{ma_thong_bao}
  async xoaThongBao(ma_thong_bao: string): Promise<void> {
    await api.delete(`/thong-bao/${ma_thong_bao}`);
  },
};
