import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { dashboardService, TongQuanTaiChinh } from '../../services/dashboardService';
import { danhMucService, DanhMucItem } from '../../services/danhMucService';
import { giaoDichService, GiaoDichItem } from '../../services/giaoDichService';
import { taiKhoanService, TaiKhoanItem } from '../../services/taiKhoanService';
import { thongBaoService } from '../../services/thongBaoService';
import { CategoryIcon } from '../../components/CategoryIcon';
import { useAuth } from '../../context/AuthContext';
import { getAuthToken } from '../../services/api';

export default function HomeScreen({ navigation }: any) {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState<TongQuanTaiChinh | null>(null);
  const [recentTransactions, setRecentTransactions] = useState<GiaoDichItem[]>([]);
  const [categoryMap, setCategoryMap] = useState<Record<string, DanhMucItem>>({});
  const [walletMap, setWalletMap] = useState<Record<string, TaiKhoanItem>>({});
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    if (!getAuthToken()) return;
    try {
      const [data, txRes, cats, wallets, count] = await Promise.all([
        dashboardService.layTongQuan().catch(() => null),
        giaoDichService.layDanhSach({ trang: 1, kich_thuoc: 5 }).catch(() => null),
        danhMucService.layDanhSach().catch(() => [] as DanhMucItem[]),
        taiKhoanService.layDanhSachVi().catch(() => [] as TaiKhoanItem[]),
        thongBaoService.laySoLuongChuaDoc().catch(() => 0),
      ]);
      if (data) setDashboard(data);
      if (txRes?.items) setRecentTransactions(txRes.items);
      if (cats.length > 0) {
        const map: Record<string, DanhMucItem> = {};
        cats.forEach((c) => {
          map[c.ma_danh_muc] = c;
        });
        setCategoryMap(map);
      }
      if (wallets.length > 0) {
        const wMap: Record<string, TaiKhoanItem> = {};
        wallets.forEach((w) => {
          wMap[w.ma_vi] = w;
        });
        setWalletMap(wMap);
      }
      setUnreadNotifs(count);
    } catch (_) {
      // Giữ dữ liệu hiện tại nếu gặp lỗi mạng
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  // Số liệu thật từ backend (mặc định 0 khi người dùng mới chưa có giao dịch)
  const balance = Number(dashboard?.tong_so_du ?? 0);
  const income = Number(dashboard?.tong_thu ?? 0);
  const expense = Number(dashboard?.tong_chi ?? 0);
  const growthRate = dashboard?.so_voi_ky_truoc?.thay_doi_chi_phan_tram ?? 0;
  const displayName = user?.ho_ten || 'Người dùng FinAI';
  const budgetAlert = dashboard?.ngan_sach?.find((b) => b.canh_bao);
  const hasAnyTransaction = income > 0 || expense > 0 || recentTransactions.length > 0;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {/* Top Header */}
        <View style={styles.header}>
          <View style={styles.userInfo}>
            <View style={styles.avatarMini}>
              <MaterialCommunityIcons name="brain" size={18} color="#090d16" />
            </View>
            <View>
              <View style={styles.rowAlign}>
                <Text style={styles.brandTitle}>FinAI</Text>
                <View style={styles.badgePro}>
                  <Text style={styles.badgeProText}>PRO</Text>
                </View>
              </View>
              <Text style={styles.subGreeting}>Tổng quan tài chính</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => navigation.navigate('Notifications')}
          >
            <Ionicons name="notifications-outline" size={20} color={Colors.textPrimary} />
            {unreadNotifs > 0 && <View style={styles.notifBadge} />}
          </TouchableOpacity>
        </View>

        {/* Greeting Banner */}
        <View style={styles.greetingSection}>
          <Text style={styles.greetingStatus}>• Xin chào buổi sáng,</Text>
          <View style={styles.rowBetween}>
            <Text style={styles.userName}>{displayName}</Text>
            <View style={styles.syncBadge}>
              <Text style={styles.syncText}>Đã đồng bộ AI</Text>
            </View>
          </View>
        </View>

        {/* Net Worth Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.heroLabel}>TỔNG SỐ DƯ KHẢ DỤNG</Text>
            <View style={styles.growthBadge}>
              <Ionicons name="trending-up" size={14} color={Colors.primary} />
              <Text style={styles.growthText}>
                {growthRate > 0 ? `+${growthRate}%` : `${growthRate}%`} MoM
              </Text>
            </View>
          </View>

          <Text style={styles.balanceText}>
            {balance.toLocaleString('vi-VN')} <Text style={styles.currencySymbol}>đ</Text>
          </Text>

          <View style={styles.heroMeta}>
            <Text style={styles.metaMuted}>
              {dashboard?.tai_khoan?.length ? `${dashboard.tai_khoan.length} tài khoản kết nối` : 'Chi tiêu ổn định'}
            </Text>
            <Text style={styles.metaMuted}>Kỳ: T{new Date().getMonth() + 1}/{new Date().getFullYear()}</Text>
          </View>

          {/* Quick Actions inside Card */}
          <View style={styles.heroButtons}>
            <TouchableOpacity
              style={styles.btnPrimaryEmerald}
              onPress={() => navigation.navigate('Giao dịch')}
            >
              <Ionicons name="swap-horizontal" size={16} color="#090d16" />
              <Text style={styles.btnTextDark}>Tạo giao dịch</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.btnOutlineSecondary}
              onPress={() => navigation.navigate('Wallets')}
            >
              <Ionicons name="wallet-outline" size={16} color={Colors.textPrimary} />
              <Text style={styles.btnTextLight}>Nạp / Quản lý ví</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Income & Expense Split Cards */}
        <View style={styles.splitRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>TỔNG THU</Text>
            <Text style={styles.statIncome}>+{income.toLocaleString('vi-VN')}đ</Text>
            <Text style={styles.statSub}>
              {`${dashboard?.thu_theo_danh_muc?.length ?? 0} nguồn thu`}
            </Text>
          </View>

          <View style={styles.statBox}>
            <Text style={styles.statLabel}>TỔNG CHI</Text>
            <Text style={styles.statExpense}>-{expense.toLocaleString('vi-VN')}đ</Text>
            <Text style={styles.statSub}>
              {dashboard?.ti_le_tiet_kiem !== null && dashboard?.ti_le_tiet_kiem !== undefined
                ? `Tích lũy ${dashboard.ti_le_tiet_kiem}%`
                : dashboard?.ngan_sach?.length
                ? `${dashboard.ngan_sach.length} hạn mức NS`
                : 'Chưa có ngân sách'}
            </Text>
          </View>
        </View>

        {/* AI Smart Risk Alert */}
        <View style={styles.aiAlertCard}>
          <View style={styles.aiAlertHeader}>
            <View style={styles.rowAlign}>
              <MaterialCommunityIcons name="robot" size={18} color={Colors.primary} />
              <Text style={styles.aiAlertTitle}>CẢNH BÁO THÔNG MINH FINAI</Text>
            </View>
            {budgetAlert && <View style={styles.alertDot} />}
          </View>
          <Text style={styles.aiAlertDesc}>
            {budgetAlert
              ? `Ngân sách ${budgetAlert.ten} đã sử dụng ${budgetAlert.ti_le_su_dung}%!`
              : !hasAnyTransaction
              ? 'Chưa có dữ liệu giao dịch trong kỳ. Hãy thêm ví, tạo giao dịch hoặc nhờ Trợ lý AI ghi chép tự động.'
              : dashboard?.ngan_sach?.length
              ? 'Các hạn mức ngân sách tháng này đang trong tầm kiểm soát an toàn.'
              : 'Chi tiêu trong kỳ đang ổn định. Bấm "Tối ưu cùng AI" để nhận phân tích chi tiết.'}
          </Text>
          <View style={styles.aiActionRow}>
            <TouchableOpacity
              style={styles.rowAlign}
              onPress={() => navigation.navigate('Trợ lý AI')}
            >
              <Text style={styles.aiLinkText}>Tối ưu cùng AI</Text>
              <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('Báo cáo')}>
              <Text style={styles.aiDetailLink}>Xem chi tiết</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Operations 4-Grid */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>THAO TÁC NHANH</Text>
          <Text style={styles.sectionSub}>Truy cập tức thì</Text>
        </View>

        <View style={styles.gridFour}>
          {[
            { icon: 'mic', label: 'AI Voice', target: 'Giao dịch' },
            { icon: 'cart-outline', label: 'Khoản chi', target: 'Giao dịch' },
            { icon: 'cash-outline', label: 'Khoản thu', target: 'Giao dịch' },
            { icon: 'pie-chart-outline', label: 'Báo cáo', target: 'Báo cáo' },
          ].map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.gridItem}
              onPress={() => navigation.navigate(item.target)}
            >
              <View style={styles.gridIconCircle}>
                <Ionicons name={item.icon as any} size={20} color={Colors.primary} />
              </View>
              <Text style={styles.gridLabel}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Recent Transactions */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>GIAO DỊCH GẦN ĐÂY</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Giao dịch')}>
            <Text style={styles.linkEmerald}>Xem tất cả &gt;</Text>
          </TouchableOpacity>
        </View>

        {recentTransactions.length > 0 ? (
          recentTransactions.map((tx) => {
            const firstDetail = tx.chi_tiets?.[0];
            const cat = firstDetail?.ma_danh_muc ? categoryMap[firstDetail.ma_danh_muc] : undefined;
            const isIncome = cat?.loai === 'THU';
            const walletName = walletMap[tx.ma_vi]?.ten || 'Ví chính';
            return (
              <View key={tx.ma_giao_dich} style={styles.txCard}>
                <View style={styles.txIconContainer}>
                  <CategoryIcon
                    icon={cat?.bieu_tuong}
                    size={20}
                    color={isIncome ? Colors.primary : '#f59e0b'}
                    fallback={isIncome ? 'cash-outline' : 'receipt-outline'}
                  />
                </View>
                <View style={styles.txInfo}>
                  <Text style={styles.txTitle}>{firstDetail?.ten_mat_hang || tx.ghi_chu || 'Giao dịch'}</Text>
                  <Text style={styles.txCategory}>
                    {cat?.ten ? `${cat.ten} • ` : ''}
                    {new Date(tx.ngay_giao_dich).toLocaleDateString('vi-VN')}
                  </Text>
                </View>
                <View style={styles.txAmountCol}>
                  <Text
                    style={[
                      styles.txAmountExpense,
                      isIncome && { color: Colors.primary },
                    ]}
                  >
                    {isIncome ? '+' : '-'}{Number(tx.tong_tien).toLocaleString('vi-VN')}đ
                  </Text>
                  <Text style={styles.txWallet}>{walletName}</Text>
                </View>
              </View>
            );
          })
        ) : (
          <TouchableOpacity
            style={styles.txCard}
            onPress={() => navigation.navigate('Giao dịch')}
          >
            <View style={styles.txIconContainer}>
              <Ionicons name="add-circle-outline" size={20} color={Colors.primary} />
            </View>
            <View style={styles.txInfo}>
              <Text style={styles.txTitle}>Chưa có giao dịch nào</Text>
              <Text style={styles.txCategory}>Chạm để tạo giao dịch đầu tiên bằng tay hoặc AI</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 90,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarMini: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandTitle: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  badgePro: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 6,
  },
  badgeProText: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '800',
  },
  subGreeting: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surfaceCard,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  notifBadge: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.accentRose,
  },
  greetingSection: {
    marginBottom: 16,
  },
  greetingStatus: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  userName: {
    color: Colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
  },
  syncBadge: {
    backgroundColor: Colors.surfaceCard,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  syncText: {
    color: Colors.textSecondary,
    fontSize: 11,
  },
  heroCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  heroLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  growthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    gap: 4,
  },
  growthText: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  balanceText: {
    color: Colors.textPrimary,
    fontSize: 32,
    fontWeight: '900',
    marginTop: 8,
  },
  currencySymbol: {
    fontSize: 20,
    color: Colors.primary,
  },
  heroMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 16,
  },
  metaMuted: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  heroButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  btnPrimaryEmerald: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  btnTextDark: {
    color: '#090d16',
    fontWeight: '700',
    fontSize: 13,
  },
  btnOutlineSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceCardElevated,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  btnTextLight: {
    color: Colors.textPrimary,
    fontWeight: '600',
    fontSize: 13,
  },
  splitRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    backgroundColor: Colors.surfaceCard,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  statIncome: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: '800',
    marginVertical: 4,
  },
  statExpense: {
    color: Colors.accentRose,
    fontSize: 16,
    fontWeight: '800',
    marginVertical: 4,
  },
  statSub: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  aiAlertCard: {
    backgroundColor: 'rgba(244, 63, 94, 0.06)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.25)',
    marginBottom: 20,
  },
  aiAlertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  aiAlertTitle: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '800',
    marginLeft: 6,
  },
  alertDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accentRose,
  },
  aiAlertDesc: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 10,
  },
  textHighlightRed: {
    color: Colors.accentRose,
    fontWeight: '700',
  },
  aiActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  aiLinkText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  aiDetailLink: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  sectionSub: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  linkEmerald: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  gridFour: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  gridItem: {
    flex: 1,
    alignItems: 'center',
  },
  gridIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.surfaceCard,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 6,
  },
  gridLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '500',
  },
  txCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceCard,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 10,
  },
  txIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  txInfo: {
    flex: 1,
  },
  txTitle: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  txCategory: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  txAmountCol: {
    alignItems: 'flex-end',
  },
  txAmountExpense: {
    color: Colors.accentRose,
    fontSize: 14,
    fontWeight: '700',
  },
  txWallet: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  rowAlign: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
