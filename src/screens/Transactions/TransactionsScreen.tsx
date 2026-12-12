import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Alert,
  RefreshControl,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '../../constants/colors';
import { CategoryIcon } from '../../components/CategoryIcon';
import { aiService, BanNhapGiaoDich } from '../../services/aiService';
import { danhMucService, DanhMucItem } from '../../services/danhMucService';
import { giaoDichService, GiaoDichItem } from '../../services/giaoDichService';
import { taiKhoanService, TaiKhoanItem } from '../../services/taiKhoanService';
import { authService } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';
import { getAuthToken } from '../../services/api';

interface TransactionItem {
  id: string;
  title: string;
  category: string;
  wallet: string;
  amount: number;
  type: 'expense' | 'income';
  time: string;
  icon: string;
  iconBg: string;
  iconColor: string;
}

export default function TransactionsScreen({ navigation }: any) {
  const { user, refreshUser } = useAuth();
  const isPro = user?.goi_dich_vu === 'TRAPHI' || user?.vai_tro === 'QUANTRIVIEN';
  const [upgradingPro, setUpgradingPro] = useState(false);

  const [activeFilter, setActiveFilter] = useState<'all' | 'expense' | 'income'>('all');
  const [quickInput, setQuickInput] = useState('');
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [isOcrProcessing, setIsOcrProcessing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [wallets, setWallets] = useState<TaiKhoanItem[]>([]);
  const [rawDraft, setRawDraft] = useState<BanNhapGiaoDich | null>(null);
  const [aiDraft, setAiDraft] = useState<{
    title: string;
    amount: string;
    isIncome: boolean;
    category: string;
    wallet: string;
    walletId: string;
    reason?: string;
    items?: {
      ten_mat_hang: string;
      ten_danh_muc: string;
      so_luong: number;
      don_gia: number;
      thanh_tien: number;
    }[];
  } | null>(null);

  const loadTransactions = async () => {
    if (!getAuthToken()) return;
    try {
      const loai = activeFilter === 'all' ? undefined : (activeFilter === 'expense' ? 'CHI' : 'THU');
      const [res, cats, walletList] = await Promise.all([
        giaoDichService.layDanhSach({ loai, kich_thuoc: 50 }).catch(() => null),
        danhMucService.layDanhSach().catch(() => [] as DanhMucItem[]),
        taiKhoanService.layDanhSachVi().catch(() => [] as TaiKhoanItem[]),
      ]);

      setWallets(walletList);
      const catMap = new Map(cats.map((c) => [c.ma_danh_muc, c]));
      const walletMap = new Map(walletList.map((w) => [w.ma_vi, w]));

      if (res?.items) {
        const mapped: TransactionItem[] = res.items.map((t, idx) => {
          const detail = t.chi_tiets?.[0];
          const cat = detail?.ma_danh_muc ? catMap.get(detail.ma_danh_muc) : undefined;
          const isIncome = cat?.loai === 'THU';
          const walletObj = walletMap.get(t.ma_vi);
          const uniqueCats = Array.from(
            new Set(
              (t.chi_tiets || [])
                .map((ct) => (ct.ma_danh_muc ? catMap.get(ct.ma_danh_muc)?.ten : undefined))
                .filter(Boolean)
            )
          );
          const categoryLabel =
            uniqueCats.length > 1
              ? `${uniqueCats.join(', ')} (${t.chi_tiets.length} món)`
              : cat?.ten || (isIncome ? 'Thu nhập' : 'Chi tiêu');
          const titleLabel =
            (t.chi_tiets?.length || 0) > 1
              ? t.ghi_chu || `${detail?.ten_mat_hang} (+${t.chi_tiets.length - 1} món)`
              : detail?.ten_mat_hang || t.ghi_chu || `Giao dịch #${idx + 1}`;
          return {
            id: t.ma_giao_dich,
            title: titleLabel,
            category: categoryLabel,
            wallet: walletObj?.ten || 'Ví chính',
            amount: Number(t.tong_tien) || 0,
            type: isIncome ? 'income' : 'expense',
            time: new Date(t.ngay_giao_dich).toLocaleDateString('vi-VN'),
            icon: cat?.bieu_tuong || (isIncome ? 'cash-outline' : 'receipt-outline'),
            iconBg: isIncome ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)',
            iconColor: isIncome ? Colors.primary : '#f59e0b',
          };
        });
        setTransactions(mapped);
      }
    } catch (_) {
      // Giữ danh sách hiện tại nếu lỗi mạng
    }
  };

  useEffect(() => {
    loadTransactions();
  }, [activeFilter]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTransactions();
    setRefreshing(false);
  };

  // Gọi API AI Nhập Nhanh: POST /api/v1/ai/nhap-nhanh
  const handleQuickLogAI = async () => {
    if (!quickInput.trim()) {
      Alert.alert('Thông báo', 'Vui lòng nhập nội dung thu/chi hoặc chạm vào mic để điền mẫu.');
      return;
    }

    setIsAiProcessing(true);
    try {
      const res = await aiService.nhapNhanh({ van_ban: quickInput });
      if (res.trang_thai === 'DA_LUU') {
        Alert.alert('Thành công! 🎉', res.thong_diep || 'FinAI đã nhận diện và tự động lưu giao dịch vào sổ!');
        setQuickInput('');
        setAiDraft(null);
        setRawDraft(null);
        await loadTransactions();
      } else if (
        (res.trang_thai === 'CAN_XAC_NHAN' || res.trang_thai === 'XEM_TRUOC') &&
        res.ban_nhap?.length > 0
      ) {
        const b = res.ban_nhap[0];
        setRawDraft(b);
        const item = b.chi_tiets?.[0];
        const isIncome = b.loai === 'THU';
        const amountNum = Number(b.tong_tien || 0);
        const fallbackWallet = wallets[0];
        const chosenWalletId = b.ma_vi || fallbackWallet?.ma_vi || '';
        const chosenWalletName =
          b.ten_vi ||
          wallets.find((w) => w.ma_vi === chosenWalletId)?.ten ||
          'Chưa chọn ví';
        setAiDraft({
          title:
            b.chi_tiets && b.chi_tiets.length > 1
              ? b.ghi_chu || `${item?.ten_mat_hang} (+${b.chi_tiets.length - 1} món)`
              : item?.ten_mat_hang || b.ghi_chu || quickInput,
          amount: `${isIncome ? '+' : '-'}${amountNum.toLocaleString('vi-VN')} đ`,
          isIncome,
          category:
            b.chi_tiets && b.chi_tiets.length > 1
              ? `${b.chi_tiets.length} sản phẩm`
              : item?.ten_danh_muc || (isIncome ? 'Thu nhập' : 'Chi tiêu'),
          wallet: chosenWalletName,
          walletId: chosenWalletId,
          reason: res.ly_do?.[0]?.thong_diep || undefined,
          items: (b.chi_tiets || []).map((ct) => ({
            ten_mat_hang: ct.ten_mat_hang,
            ten_danh_muc: ct.ten_danh_muc || (isIncome ? 'Thu nhập' : 'Chi tiêu'),
            so_luong: Number(ct.so_luong) || 1,
            don_gia: Number(ct.don_gia) || 0,
            thanh_tien: Number(ct.thanh_tien) || (Number(ct.so_luong) || 1) * (Number(ct.don_gia) || 0),
          })),
        });
        setQuickInput('');
      } else {
        Alert.alert(
          'Chưa nhận diện được',
          res.thong_diep || 'Câu vừa nhập không phải giao dịch thu/chi hợp lệ. Ví dụ: "nhận lương 10m" hoặc "ăn phở 45k".'
        );
      }
    } catch (err: any) {
      Alert.alert('Lỗi AI Quick-Log', err.message || 'Không thể phân tích giao dịch lúc này.');
    } finally {
      setIsAiProcessing(false);
    }
  };

  // Quét OCR ảnh hóa đơn: POST /api/v1/ai/ocr-hoa-don
  const processOcrAsset = async (asset: ImagePicker.ImagePickerAsset) => {
    if (!asset.base64) {
      Alert.alert('Lỗi ảnh', 'Không đọc được dữ liệu ảnh base64. Vui lòng thử ảnh khác.');
      return;
    }
    setIsOcrProcessing(true);
    try {
      const res = await aiService.ocrHoaDon({
        hinh_anh_base64: asset.base64,
        mime_type: asset.mimeType || 'image/jpeg',
        tu_dong_luu: false,
      });

      if (
        (res.trang_thai === 'CAN_XAC_NHAN' || res.trang_thai === 'XEM_TRUOC') &&
        res.ban_nhap?.length > 0
      ) {
        const b = res.ban_nhap[0];
        setRawDraft(b);
        const item = b.chi_tiets?.[0];
        const isIncome = b.loai === 'THU';
        const amountNum = Number(b.tong_tien || 0);
        const fallbackWallet = wallets[0];
        const chosenWalletId = b.ma_vi || fallbackWallet?.ma_vi || '';
        const chosenWalletName =
          b.ten_vi ||
          wallets.find((w) => w.ma_vi === chosenWalletId)?.ten ||
          'Chưa chọn ví';
        setAiDraft({
          title:
            b.chi_tiets && b.chi_tiets.length > 1
              ? b.ghi_chu || `Hóa đơn (${b.chi_tiets.length} sản phẩm)`
              : item?.ten_mat_hang || b.ghi_chu || 'Hóa đơn OCR',
          amount: `${isIncome ? '+' : '-'}${amountNum.toLocaleString('vi-VN')} đ`,
          isIncome,
          category:
            b.chi_tiets && b.chi_tiets.length > 1
              ? `${b.chi_tiets.length} sản phẩm`
              : item?.ten_danh_muc || (isIncome ? 'Thu nhập' : 'Chi tiêu'),
          wallet: chosenWalletName,
          walletId: chosenWalletId,
          reason: res.ly_do?.[0]?.thong_diep || 'Đã trích xuất từng sản phẩm từ ảnh hóa đơn',
          items: (b.chi_tiets || []).map((ct) => ({
            ten_mat_hang: ct.ten_mat_hang,
            ten_danh_muc: ct.ten_danh_muc || (isIncome ? 'Thu nhập' : 'Chi tiêu'),
            so_luong: Number(ct.so_luong) || 1,
            don_gia: Number(ct.don_gia) || 0,
            thanh_tien: Number(ct.thanh_tien) || (Number(ct.so_luong) || 1) * (Number(ct.don_gia) || 0),
          })),
        });
      } else {
        Alert.alert(
          'Không đọc được hóa đơn',
          res.thong_diep || 'Ảnh không phải hóa đơn hoặc quá mờ. Vui lòng chụp lại rõ hơn.'
        );
      }
    } catch (err: any) {
      Alert.alert('Lỗi OCR Hóa đơn', err.message || 'Không thể quét hóa đơn lúc này.');
    } finally {
      setIsOcrProcessing(false);
    }
  };

  const pickImageFromLibrary = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Cần quyền truy cập', 'Vui lòng cấp quyền thư viện ảnh để chọn ảnh hóa đơn.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      base64: true,
      quality: 0.7,
    });
    if (!result.canceled && result.assets?.[0]) {
      await processOcrAsset(result.assets[0]);
    }
  };

  const captureReceiptWithCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Cần quyền Camera', 'Vui lòng cấp quyền camera để chụp ảnh hóa đơn.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      base64: true,
      quality: 0.7,
    });
    if (!result.canceled && result.assets?.[0]) {
      await processOcrAsset(result.assets[0]);
    }
  };

  const handleOcrReceipt = async () => {
    if (isOcrProcessing || isAiProcessing) return;
    if (Platform.OS === 'web') {
      await pickImageFromLibrary();
      return;
    }
    Alert.alert('Quét hóa đơn (AI OCR)', 'Chọn nguồn ảnh hóa đơn:', [
      { text: 'Chụp ảnh hóa đơn', onPress: captureReceiptWithCamera },
      { text: 'Chọn từ thư viện', onPress: pickImageFromLibrary },
      { text: 'Hủy', style: 'cancel' },
    ]);
  };

  // Xác nhận bản nháp: POST /api/v1/giao-dich
  const handleConfirmDraft = async () => {
    const targetWalletId = aiDraft?.walletId || rawDraft?.ma_vi || wallets[0]?.ma_vi;
    if (!targetWalletId) {
      Alert.alert('Chưa có ví', 'Bạn cần tạo ít nhất 1 ví trước khi lưu giao dịch.');
      return;
    }
    if (!rawDraft || !rawDraft.chi_tiets?.length) {
      Alert.alert('Thiếu thông tin', 'Không có chi tiết giao dịch để lưu.');
      return;
    }
    const missingCat = rawDraft.chi_tiets.find((ct) => !ct.ma_danh_muc);
    if (missingCat) {
      Alert.alert(
        'Chưa xác định danh mục',
        `Chưa phân loại được danh mục cho "${missingCat.ten_mat_hang}".`
      );
      return;
    }

    try {
      if (rawDraft.chi_tiets.length > 1) {
        // Chia từng sản phẩm đã phân loại thành từng lịch sử giao dịch riêng biệt
        for (const ct of rawDraft.chi_tiets) {
          const itemNote = rawDraft.ghi_chu
            ? `${ct.ten_mat_hang} (${rawDraft.ghi_chu})`
            : ct.ten_mat_hang;
          await giaoDichService.taoGiaoDich({
            ma_vi: targetWalletId,
            ngay_giao_dich: rawDraft.ngay_giao_dich,
            ghi_chu: itemNote.slice(0, 200),
            chi_tiets: [
              {
                ma_danh_muc: ct.ma_danh_muc!,
                ten_mat_hang: ct.ten_mat_hang,
                so_luong: Number(ct.so_luong) || 1,
                don_gia: Number(ct.don_gia) || 0,
              },
            ],
          });
        }
      } else {
        const ct = rawDraft.chi_tiets[0];
        await giaoDichService.taoGiaoDich({
          ma_vi: targetWalletId,
          ngay_giao_dich: rawDraft.ngay_giao_dich,
          ghi_chu: rawDraft.ghi_chu,
          chi_tiets: [
            {
              ma_danh_muc: ct.ma_danh_muc!,
              ten_mat_hang: ct.ten_mat_hang,
              so_luong: Number(ct.so_luong) || 1,
              don_gia: Number(ct.don_gia) || 0,
            },
          ],
        });
      }
      await loadTransactions();
      Alert.alert(
        'Thành công 🎉',
        rawDraft.chi_tiets.length > 1
          ? `Đã tách và lưu ${rawDraft.chi_tiets.length} giao dịch riêng biệt vào lịch sử!`
          : 'Đã lưu giao dịch vào sổ!'
      );
      setAiDraft(null);
      setRawDraft(null);
    } catch (err: any) {
      Alert.alert('Lỗi lưu giao dịch', err.message || 'Không thể lưu giao dịch.');
    }
  };

  const filteredList = transactions.filter((item) => {
    if (activeFilter === 'all') return true;
    return item.type === activeFilter;
  });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Sổ Giao Dịch</Text>
          <Text style={styles.headerSub}>Theo dõi thu chi & Trích xuất tự động</Text>
        </View>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => navigation.navigate('Wallets')}
        >
          <Ionicons name="wallet-outline" size={20} color={Colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {/* AI Quick-Log Box */}
        <View style={styles.quickLogCard}>
          <View style={styles.quickLogHeader}>
            <View style={styles.rowAlign}>
              <View style={styles.aiTagDot} />
              <Text style={styles.quickLogTitle}>FINAI QUICK-LOG</Text>
            </View>
            <Text style={styles.quickLogSub}>Tự động nhận diện danh mục & ví</Text>
          </View>

          {!isPro ? (
            <View
              style={{
                backgroundColor: 'rgba(16, 185, 129, 0.08)',
                borderWidth: 1,
                borderColor: 'rgba(16, 185, 129, 0.3)',
                borderRadius: 14,
                padding: 14,
                gap: 10,
              }}
            >
              <View style={styles.rowAlign}>
                <Ionicons name="lock-closed" size={16} color={Colors.primary} />
                <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700', marginLeft: 8 }}>
                  AI Quick-Log chỉ dành cho gói PRO
                </Text>
              </View>
              <Text style={{ color: Colors.textMuted, fontSize: 12, lineHeight: 18 }}>
                Nâng cấp tài khoản lên gói PRO để sử dụng AI tự động bóc tách thu/chi từ câu tiếng Việt.
              </Text>
              <TouchableOpacity
                style={{
                  backgroundColor: Colors.primary,
                  paddingVertical: 10,
                  borderRadius: 999,
                  alignItems: 'center',
                }}
                disabled={upgradingPro}
                onPress={async () => {
                  setUpgradingPro(true);
                  try {
                    await authService.nangCapPro();
                    await refreshUser();
                    Alert.alert('Thành công 🎉', 'Tài khoản đã được nâng cấp lên gói PRO!');
                  } catch (err: any) {
                    Alert.alert('Lỗi', err.message || 'Không thể nâng cấp lúc này');
                  } finally {
                    setUpgradingPro(false);
                  }
                }}
              >
                <Text style={{ color: '#090d16', fontSize: 12, fontWeight: '800' }}>
                  {upgradingPro ? 'Đang nâng cấp...' : 'Nâng cấp lên PRO để sử dụng AI'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.inputRow}>
              <TextInput
                style={styles.textInput}
                placeholder="VD: Ăn phở bò 45k ví MoMo..."
                placeholderTextColor={Colors.textMuted}
                value={quickInput}
                onChangeText={setQuickInput}
              />
              <TouchableOpacity
                style={styles.micBtn}
                activeOpacity={0.8}
                onPress={handleOcrReceipt}
                disabled={isOcrProcessing || isAiProcessing}
                accessibilityLabel="Quét OCR hóa đơn"
              >
                {isOcrProcessing ? (
                  <ActivityIndicator size="small" color="#090d16" />
                ) : (
                  <Ionicons name="scan-outline" size={18} color="#090d16" />
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.sendAiBtn}
                activeOpacity={0.8}
                onPress={handleQuickLogAI}
                disabled={isAiProcessing || isOcrProcessing}
              >
                {isAiProcessing ? (
                  <ActivityIndicator size="small" color={Colors.primary} />
                ) : (
                  <Ionicons name="sparkles" size={16} color={Colors.primary} />
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* AI Parsed Draft Preview */}
          {aiDraft && (
            <View style={styles.draftCard}>
              <View style={styles.rowBetween}>
                <View style={styles.rowAlign}>
                  <MaterialCommunityIcons name="robot" size={16} color={Colors.primary} />
                  <Text style={styles.draftTitle}>Bản nháp AI bóc tách</Text>
                </View>
                <TouchableOpacity onPress={() => setAiDraft(null)}>
                  <Ionicons name="close" size={16} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={styles.draftDetailsRow}>
                <View style={styles.draftField}>
                  <Text style={styles.draftLabel}>Giao dịch</Text>
                  <Text style={styles.draftValue}>{aiDraft.title}</Text>
                </View>
                <View style={styles.draftField}>
                  <Text style={styles.draftLabel}>Số tiền ({aiDraft.isIncome ? 'Khoản thu' : 'Khoản chi'})</Text>
                  <Text
                    style={[
                      styles.draftValue,
                      { color: aiDraft.isIncome ? Colors.primary : Colors.accentRose },
                    ]}
                  >
                    {aiDraft.amount}
                  </Text>
                </View>
                <View style={styles.draftField}>
                  <Text style={styles.draftLabel}>Danh mục • Ví</Text>
                  <Text style={styles.draftValueHighlight}>
                    {aiDraft.category} • {aiDraft.wallet}
                  </Text>
                </View>
              </View>

              {aiDraft.items && aiDraft.items.length > 0 && (
                <View
                  style={{
                    backgroundColor: 'rgba(15, 19, 28, 0.7)',
                    borderRadius: 10,
                    padding: 10,
                    marginBottom: 10,
                    gap: 8,
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.06)',
                  }}
                >
                  <Text style={{ color: Colors.textMuted, fontSize: 10, fontWeight: '700' }}>
                    CHI TIẾT TỪNG SẢN PHẨM ({aiDraft.items.length})
                  </Text>
                  {aiDraft.items.map((it, i) => (
                    <View
                      key={`${it.ten_mat_hang}-${i}`}
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        paddingTop: i > 0 ? 6 : 0,
                        borderTopWidth: i > 0 ? 1 : 0,
                        borderTopColor: 'rgba(255,255,255,0.05)',
                      }}
                    >
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>
                          {it.ten_mat_hang} {it.so_luong > 1 ? `x${it.so_luong}` : ''}
                        </Text>
                        <Text style={{ color: Colors.primary, fontSize: 11, marginTop: 1 }}>
                          {it.ten_danh_muc}
                        </Text>
                      </View>
                      <Text
                        style={{
                          color: aiDraft.isIncome ? Colors.primary : Colors.accentRose,
                          fontSize: 12,
                          fontWeight: '700',
                        }}
                      >
                        {aiDraft.isIncome ? '+' : '-'}
                        {it.thanh_tien.toLocaleString('vi-VN')} đ
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {wallets.length > 1 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginBottom: 10 }}
                >
                  {wallets.map((w) => {
                    const selected = aiDraft.walletId === w.ma_vi;
                    return (
                      <TouchableOpacity
                        key={w.ma_vi}
                        onPress={() =>
                          setAiDraft((prev) =>
                            prev ? { ...prev, walletId: w.ma_vi, wallet: w.ten } : prev
                          )
                        }
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 12,
                          marginRight: 8,
                          backgroundColor: selected ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255,255,255,0.06)',
                          borderWidth: 1,
                          borderColor: selected ? Colors.primary : 'rgba(255,255,255,0.1)',
                        }}
                      >
                        <Text style={{ color: selected ? Colors.primary : Colors.textMuted, fontSize: 11, fontWeight: '600' }}>
                          {w.ten}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}

              <TouchableOpacity
                style={styles.confirmDraftBtn}
                onPress={handleConfirmDraft}
              >
                <Ionicons name="checkmark-circle" size={16} color="#090d16" />
                <Text style={styles.confirmDraftText}>Xác nhận & Lưu nhanh</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Filter Chips Bar */}
        <View style={styles.filterRow}>
          <TouchableOpacity
            style={[styles.filterChip, activeFilter === 'all' && styles.filterChipActive]}
            onPress={() => setActiveFilter('all')}
          >
            <Text
              style={[
                styles.filterChipText,
                activeFilter === 'all' && styles.filterChipTextActive,
              ]}
            >
              Tất cả ({transactions.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterChip,
              activeFilter === 'expense' && styles.filterChipActive,
            ]}
            onPress={() => setActiveFilter('expense')}
          >
            <Text
              style={[
                styles.filterChipText,
                activeFilter === 'expense' && styles.filterChipTextActive,
              ]}
            >
              Khoản chi
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterChip,
              activeFilter === 'income' && styles.filterChipActive,
            ]}
            onPress={() => setActiveFilter('income')}
          >
            <Text
              style={[
                styles.filterChipText,
                activeFilter === 'income' && styles.filterChipTextActive,
              ]}
            >
              Khoản thu
            </Text>
          </TouchableOpacity>
        </View>

        {/* Transactions List */}
        <View style={styles.listHeaderRow}>
          <Text style={styles.listSectionTitle}>LỊCH SỬ GIAO DỊCH</Text>
          <Text style={styles.listSectionSub}>
            Tháng {new Date().getMonth() + 1}/{new Date().getFullYear()}
          </Text>
        </View>

        {filteredList.map((tx) => (
          <TouchableOpacity key={tx.id} style={styles.txCard} activeOpacity={0.7}>
            <View style={[styles.txIconBox, { backgroundColor: tx.iconBg }]}>
              <CategoryIcon icon={tx.icon} size={20} color={tx.iconColor} />
            </View>

            <View style={styles.txMainInfo}>
              <Text style={styles.txTitleText}>{tx.title}</Text>
              <Text style={styles.txSubText}>
                {tx.category} • <Text style={styles.txWalletText}>Ví: {tx.wallet}</Text>
              </Text>
              <Text style={styles.txTimeText}>{tx.time}</Text>
            </View>

            <View style={styles.txAmountBox}>
              <Text
                style={[
                  styles.txAmountValue,
                  tx.type === 'income' ? styles.colorIncome : styles.colorExpense,
                ]}
              >
                {tx.type === 'income' ? '+' : '-'}
                {tx.amount.toLocaleString('vi-VN')} đ
              </Text>
              <View style={styles.txStatusPill}>
                <Text style={styles.txStatusPillText}>Đã hoàn tất</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  headerSub: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.surfaceCard,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 95,
  },
  quickLogCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  quickLogHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  rowAlign: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  aiTagDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  quickLogTitle: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  quickLogSub: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  textInput: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: Colors.textPrimary,
    fontSize: 13,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  micBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendAiBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.surfaceCardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  aiBtnText: {
    color: Colors.primary,
    fontWeight: '700',
  },
  draftCard: {
    backgroundColor: 'rgba(16, 185, 129, 0.05)',
    borderRadius: 14,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  draftTitle: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  draftDetailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 10,
  },
  draftField: {
    flex: 1,
  },
  draftLabel: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  draftValue: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  draftValueHighlight: {
    color: Colors.secondary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  confirmDraftBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: 9,
    borderRadius: 10,
    gap: 6,
  },
  confirmDraftText: {
    color: '#090d16',
    fontWeight: '700',
    fontSize: 12,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: Colors.surfaceCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#090d16',
    fontWeight: '700',
  },
  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  listSectionTitle: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  listSectionSub: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  txCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceCard,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 10,
  },
  txIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  txMainInfo: {
    flex: 1,
  },
  txTitleText: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  txSubText: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  txWalletText: {
    color: Colors.textSecondary,
  },
  txTimeText: {
    color: Colors.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  txAmountBox: {
    alignItems: 'flex-end',
  },
  txAmountValue: {
    fontSize: 14,
    fontWeight: '800',
  },
  colorExpense: {
    color: Colors.accentRose,
  },
  colorIncome: {
    color: Colors.primary,
  },
  txStatusPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 4,
  },
  txStatusPillText: {
    color: Colors.textMuted,
    fontSize: 9,
  },
});
