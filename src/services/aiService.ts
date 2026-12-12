import { api, API_BASE_URL, getApiBaseUrl, getAuthToken } from './api';

export interface LyDoXacNhan {
  ma: string;
  thong_diep: string;
}

export interface BanNhapChiTiet {
  ma_danh_muc?: string | null;
  ten_danh_muc?: string | null;
  ten_mat_hang: string;
  so_luong: number;
  don_gia: number;
  thanh_tien: number;
}

export interface BanNhapGiaoDich {
  loai: 'THU' | 'CHI';
  ma_vi?: string | null;
  ten_vi?: string | null;
  ngay_giao_dich: string;
  ghi_chu: string;
  chi_tiets: BanNhapChiTiet[];
  tong_tien: number;
}

export interface KetQuaNhapNhanh {
  trang_thai: 'DA_LUU' | 'CAN_XAC_NHAN' | 'XEM_TRUOC' | 'KHONG_PHAI_GIAO_DICH';
  thong_diep?: string | null;
  ly_do: LyDoXacNhan[];
  ban_nhap: BanNhapGiaoDich[];
  giao_dichs: any[];
}

export interface PhienHoiThoaiItem {
  ma_phien: string;
  ma_nguoi_dung: string;
  tieu_de: string | null;
  ngay_tao: string;
}

export interface TinNhanItem {
  ma_hoi_thoai: string;
  ma_phien: string;
  nguoi_gui: 'NGUOIDUNG' | 'TROLYTHONGMINH';
  noi_dung: string;
  ngay_tao: string;
}

export const aiService = {
  // POST /api/v1/ai/nhap-nhanh
  async nhapNhanh(data: {
    van_ban: string;
    ma_vi?: string | null;
    tu_dong_luu?: boolean;
  }): Promise<KetQuaNhapNhanh> {
    const res = await api.post<KetQuaNhapNhanh>('/ai/nhap-nhanh', {
      tu_dong_luu: true,
      ...data,
    });
    return res.data;
  },

  // POST /api/v1/ai/ocr-hoa-don
  async ocrHoaDon(data: {
    hinh_anh_base64: string;
    mime_type?: string;
    ma_vi?: string | null;
    tu_dong_luu?: boolean;
  }): Promise<KetQuaNhapNhanh> {
    const res = await api.post<KetQuaNhapNhanh>('/ai/ocr-hoa-don', {
      tu_dong_luu: false,
      mime_type: 'image/jpeg',
      ...data,
    });
    return res.data;
  },

  // GET /api/v1/ai/tro-ly/phien
  async layDanhSachPhien(): Promise<{ items: PhienHoiThoaiItem[]; tong: number }> {
    const res = await api.get<{ items: PhienHoiThoaiItem[]; tong: number }>('/ai/tro-ly/phien');
    return res.data;
  },

  // GET /api/v1/ai/tro-ly/phien/{ma_phien}
  async layChiTietPhien(ma_phien: string): Promise<{ tin_nhans: TinNhanItem[] }> {
    const res = await api.get<{ tin_nhans: TinNhanItem[] }>(`/ai/tro-ly/phien/${ma_phien}`);
    return res.data;
  },

  // PATCH /api/v1/ai/tro-ly/phien/{ma_phien}
  async doiTenPhien(ma_phien: string, tieu_de: string): Promise<PhienHoiThoaiItem> {
    const res = await api.patch<PhienHoiThoaiItem>(`/ai/tro-ly/phien/${ma_phien}`, { tieu_de });
    return res.data;
  },

  // DELETE /api/v1/ai/tro-ly/phien/{ma_phien}
  async xoaPhien(ma_phien: string): Promise<void> {
    await api.delete(`/ai/tro-ly/phien/${ma_phien}`);
  },

  // POST /api/v1/ai/tro-ly/chat (SSE Stream hoặc Polling)
  async guiTinNhanChat(
    noi_dung: string,
    ma_phien?: string | null,
    onChunk?: (text: string) => void,
    onStatus?: (status: string) => void
  ): Promise<{ text: string; ma_phien?: string }> {
    const token = getAuthToken();
    try {
      const response = await fetch(`${getApiBaseUrl()}/ai/tro-ly/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          noi_dung,
          ma_phien: ma_phien || null,
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.detail || err.message || 'Lỗi kết nối Trợ lý AI');
      }

      const reader = response.body ? (response.body as any).getReader?.() : null;
      let fullText = '';
      let returnPhien = ma_phien;

      const processLine = (line: string) => {
        const trimmed = line.trim();
        if (trimmed.startsWith('data: ')) {
          try {
            const dataStr = trimmed.substring(6);
            if (!dataStr) return;
            const parsed = JSON.parse(dataStr);

            if (parsed.ma_phien) returnPhien = parsed.ma_phien;

            // Xử lý chunk nội dung trả về từ LLM
            const chunk = parsed.delta || parsed.noi_dung || '';
            if (chunk) {
              fullText += chunk;
              onChunk?.(fullText);
            }

            // Xử lý trạng thái công cụ tra cứu (vd: "Đang tính tổng quan thu chi...")
            if (parsed.mo_ta) {
              onStatus?.(parsed.mo_ta);
            }

            // Xử lý sự kiện lỗi nếu backend trả về
            if (parsed.thong_diep && parsed.code) {
              throw new Error(parsed.thong_diep);
            }
          } catch (e: any) {
            if (e.message && e.message !== 'Unexpected end of JSON input') {
              // Re-throw genuine errors
              if (e.message.includes('AI_') || e.message.includes('Lỗi')) {
                throw e;
              }
            }
          }
        }
      };

      if (reader) {
        const decoder = new TextDecoder('utf-8');
        let buffer = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          for (const line of lines) {
            processLine(line);
          }
        }
        if (buffer) processLine(buffer);
      } else {
        const rawText = await response.text();
        const lines = rawText.split('\n');
        for (const line of lines) {
          processLine(line);
        }
      }

      if (!fullText.trim()) {
        throw new Error('Trợ lý AI chưa có phản hồi');
      }

      return { text: fullText, ma_phien: returnPhien || undefined };
    } catch (err: any) {
      throw new Error(err.message || 'Lỗi khi kết nối với FinAI Copilot');
    }
  },

  // POST /api/v1/ai/phan-tich
  async taoBaoCaoPhanTich(loai: 'PHANTICHHANHVI' | 'DEXUATCHITIEU' | 'KEHOACHTIETKIEM', thang?: string) {
    const res = await api.post('/ai/phan-tich', { loai, thang });
    return res.data;
  },

  // GET /api/v1/ai/phan-tich
  async layDanhSachPhanTich() {
    const res = await api.get('/ai/phan-tich');
    return res.data;
  },
};
