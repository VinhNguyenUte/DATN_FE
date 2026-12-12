import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { taiKhoanService, TaiKhoanItem, LoaiTaiKhoanEnum } from '../../services/taiKhoanService';
import { getAuthToken } from '../../services/api';

interface DisplayWallet {
  id: string;
  name: string;
  type: LoaiTaiKhoanEnum;
  balance: number;
  currency: string;
  color: string;
  icon: string;
  isPrimary?: boolean;
}

function getWalletMeta(loai: LoaiTaiKhoanEnum): { color: string; icon: string; label: string } {
  switch (loai) {
    case 'NGANHANG':
      return { color: '#10b981', icon: 'business-outline', label: 'Ngân hàng' };
    case 'VIDIENTU':
      return { color: '#ec4899', icon: 'phone-portrait-outline', label: 'Ví điện tử' };
    case 'THETINDUNG':
      return { color: '#f59e0b', icon: 'card-outline', label: 'Thẻ tín dụng' };
    default:
      return { color: '#38bdf8', icon: 'wallet-outline', label: 'Ví tiền' };
  }
}

export default function WalletsScreen({ navigation }: any) {
  const [modalVisible, setModalVisible] = useState(false);
  const [newWalletName, setNewWalletName] = useState('');
  const [newWalletBalance, setNewWalletBalance] = useState('');
  const [newWalletType, setNewWalletType] = useState<LoaiTaiKhoanEnum>('NGANHANG');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [wallets, setWallets] = useState<DisplayWallet[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchWallets = useCallback(async () => {
    if (!getAuthToken()) return;
    try {
      const data = await taiKhoanService.layDanhSachVi();
      if (Array.isArray(data)) {
        const mapped: DisplayWallet[] = data.map((item, index) => {
          const meta = getWalletMeta(item.loai);
          return {
            id: item.ma_vi,
            name: item.ten,
            type: item.loai,
            balance: Number(item.so_du) || 0,
            currency: item.tien_te || 'VND',
            color: meta.color,
            icon: meta.icon,
            isPrimary: index === 0,
          };
        });
        setWallets(mapped);
      }
    } catch (err: any) {
      console.log('Lỗi tải danh sách ví:', err.message);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchWallets().finally(() => setLoading(false));
  }, [fetchWallets]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchWallets();
    setRefreshing(false);
  };

  const totalBalance = wallets.reduce((acc, curr) => acc + curr.balance, 0);

  const handleCreateWallet = async () => {
    if (!newWalletName.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập tên ví hoặc tài khoản');
      return;
    }

    const cleanBalance = parseFloat(newWalletBalance.replace(/[^0-9]/g, '')) || 0;
    setIsSubmitting(true);
    try {
      const created = await taiKhoanService.taoVi({
        ten: newWalletName.trim(),
        loai: newWalletType,
        so_du: cleanBalance,
        tien_te: 'VND',
      });

      const meta = getWalletMeta(created.loai);
      const newDisplay: DisplayWallet = {
        id: created.ma_vi,
        name: created.ten,
        type: created.loai,
        balance: Number(created.so_du) || 0,
        currency: created.tien_te || 'VND',
        color: meta.color,
        icon: meta.icon,
        isPrimary: wallets.length === 0,
      };

      setWallets((prev) => [...prev, newDisplay]);
      setModalVisible(false);
      setNewWalletName('');
      setNewWalletBalance('');
      Alert.alert('Thành công', `Đã khởi tạo ví "${created.ten}" thành công!`);
    } catch (err: any) {
      // Offline fallback: save locally
      const meta = getWalletMeta(newWalletType);
      const localWallet: DisplayWallet = {
        id: `w-${Date.now()}`,
        name: newWalletName.trim(),
        type: newWalletType,
        balance: cleanBalance,
        currency: 'VND',
        color: meta.color,
        icon: meta.icon,
      };
      setWallets((prev) => [...prev, localWallet]);
      setModalVisible(false);
      setNewWalletName('');
      setNewWalletBalance('');
      Alert.alert('Thông báo', `Đã thêm ví cục bộ "${localWallet.name}". (Chế độ ngoại tuyến)`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteWallet = (wallet: DisplayWallet) => {
    Alert.alert(
      'Xóa ví',
      `Bạn có chắc chắn muốn xóa ví "${wallet.name}"? Thao tác này không thể hoàn tác nếu ví đã phát sinh giao dịch.`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa ngay',
          style: 'destructive',
          onPress: async () => {
            try {
              await taiKhoanService.xoaVi(wallet.id);
              setWallets((prev) => prev.filter((w) => w.id !== wallet.id));
              Alert.alert('Thành công', 'Đã xóa ví thành công.');
            } catch (err: any) {
              Alert.alert('Không thể xóa', err.message || 'Ví đang có giao dịch phát sinh.');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header with Back Button */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={20} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ví & Tài Khoản Nguồn</Text>
        <TouchableOpacity
          style={styles.addHeaderBtn}
          onPress={() => setModalVisible(true)}
        >
          <Ionicons name="add" size={22} color="#090d16" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {/* Total Assets Summary Banner */}
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>TỔNG TÀI SẢN PHÂN BỔ</Text>
          <Text style={styles.totalValue}>
            {totalBalance.toLocaleString('vi-VN')} <Text style={styles.currencySymbol}>đ</Text>
          </Text>
          <View style={styles.totalMetaRow}>
            <View style={styles.rowAlign}>
              <Ionicons name="checkmark-circle" size={14} color={Colors.primary} />
              <Text style={styles.totalMetaText}>{wallets.length} nguồn tiền hoạt động</Text>
            </View>
            <Text style={styles.syncStatus}>Đồng bộ thời gian thực</Text>
          </View>
        </View>

        {/* Section Actions */}
        <View style={styles.quickOpsRow}>
          <TouchableOpacity
            style={styles.opBtnPrimary}
            onPress={() => setModalVisible(true)}
          >
            <Ionicons name="add-circle-outline" size={18} color="#090d16" />
            <Text style={styles.opBtnPrimaryText}>Thêm ví mới</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.opBtnOutline}
            onPress={onRefresh}
          >
            <Ionicons name="sync-outline" size={18} color={Colors.primary} />
            <Text style={styles.opBtnOutlineText}>Làm mới dữ liệu</Text>
          </TouchableOpacity>
        </View>

        {/* Wallets List */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>DANH SÁCH VÍ LIÊN KẾT</Text>
          <Text style={styles.sectionSub}>Bảo mật 256-bit</Text>
        </View>

        {loading ? (
          <ActivityIndicator size="small" color={Colors.primary} style={{ marginTop: 24 }} />
        ) : (
          wallets.map((wallet) => (
            <View key={wallet.id} style={styles.walletCard}>
              <View style={styles.walletTopRow}>
                <View style={styles.rowAlign}>
                  <View
                    style={[
                      styles.walletIconBox,
                      { backgroundColor: `${wallet.color}20` },
                    ]}
                  >
                    <Ionicons name={wallet.icon as any} size={22} color={wallet.color} />
                  </View>
                  <View>
                    <View style={styles.rowAlign}>
                      <Text style={styles.walletName}>{wallet.name}</Text>
                      {wallet.isPrimary && (
                        <View style={styles.badgePrimary}>
                          <Text style={styles.badgePrimaryText}>Mặc định</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.accountNumber}>{getWalletMeta(wallet.type).label}</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.moreBtn}
                  onPress={() => handleDeleteWallet(wallet)}
                >
                  <Ionicons name="trash-outline" size={18} color={Colors.accentRose} />
                </TouchableOpacity>
              </View>

              <View style={styles.walletBottomRow}>
                <View>
                  <Text style={styles.balanceLabel}>Số dư hiện khả dụng</Text>
                  <Text style={styles.walletBalance}>
                    {wallet.balance.toLocaleString('vi-VN')} {wallet.currency}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.transferSmallBtn}
                  onPress={() => navigation.navigate('Giao dịch')}
                >
                  <Text style={styles.transferSmallText}>Giao dịch</Text>
                  <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Modal Thêm ví mới */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Thêm Nguồn Tiền Mới</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={20} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Wallet Type Selection */}
            <Text style={styles.inputLabel}>LOẠI NGUỒN TIỀN</Text>
            <View style={styles.typeSelectorRow}>
              {[
                { label: 'Ngân hàng', value: 'NGANHANG' as LoaiTaiKhoanEnum },
                { label: 'Ví điện tử', value: 'VIDIENTU' as LoaiTaiKhoanEnum },
                { label: 'Thẻ tín dụng', value: 'THETINDUNG' as LoaiTaiKhoanEnum },
              ].map((t) => (
                <TouchableOpacity
                  key={t.value}
                  style={[
                    styles.typeChip,
                    newWalletType === t.value && styles.typeChipActive,
                  ]}
                  onPress={() => setNewWalletType(t.value)}
                >
                  <Text
                    style={[
                      styles.typeChipText,
                      newWalletType === t.value && styles.typeChipTextActive,
                    ]}
                  >
                    {t.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.inputLabel}>TÊN VÍ / TÀI KHOẢN</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="VD: MB Bank, Timo, Ví ZaloPay..."
              placeholderTextColor={Colors.textMuted}
              value={newWalletName}
              onChangeText={setNewWalletName}
            />

            <Text style={styles.inputLabel}>SỐ DƯ BAN ĐẦU (VND)</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="VD: 5.000.000"
              placeholderTextColor={Colors.textMuted}
              keyboardType="numeric"
              value={newWalletBalance}
              onChangeText={setNewWalletBalance}
            />

            <TouchableOpacity
              style={[styles.modalSubmitBtn, isSubmitting && { opacity: 0.7 }]}
              onPress={handleCreateWallet}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#090d16" />
              ) : (
                <Text style={styles.modalSubmitText}>Tạo ví & Theo dõi ngay</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.surfaceCard,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  headerTitle: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  addHeaderBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 90,
  },
  totalCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  totalLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 6,
  },
  totalValue: {
    color: Colors.textPrimary,
    fontSize: 30,
    fontWeight: '900',
    marginBottom: 12,
  },
  currencySymbol: {
    fontSize: 20,
    color: Colors.primary,
  },
  totalMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 12,
  },
  rowAlign: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  totalMetaText: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginLeft: 6,
    fontWeight: '600',
  },
  syncStatus: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  quickOpsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  opBtnPrimary: {
    flex: 1,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  opBtnPrimaryText: {
    color: '#090d16',
    fontWeight: '700',
    fontSize: 13,
  },
  opBtnOutline: {
    flex: 1,
    backgroundColor: Colors.surfaceCard,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  opBtnOutlineText: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 13,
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
    fontWeight: '800',
    letterSpacing: 1,
  },
  sectionSub: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '600',
  },
  walletCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
  },
  walletTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  walletIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  walletName: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    marginRight: 6,
  },
  badgePrimary: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgePrimaryText: {
    color: Colors.primary,
    fontSize: 9,
    fontWeight: '700',
  },
  accountNumber: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  moreBtn: {
    padding: 6,
  },
  walletBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
    paddingTop: 12,
  },
  balanceLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    marginBottom: 4,
  },
  walletBalance: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  transferSmallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  transferSmallText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.surfaceCard,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  modalTitle: {
    color: Colors.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  inputLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 8,
    marginTop: 10,
  },
  typeSelectorRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  typeChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  typeChipActive: {
    borderColor: Colors.primary,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  typeChipText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  typeChipTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  modalInput: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.textPrimary,
    fontSize: 14,
    marginBottom: 10,
  },
  modalSubmitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 16,
  },
  modalSubmitText: {
    color: '#090d16',
    fontWeight: '800',
    fontSize: 15,
  },
});
