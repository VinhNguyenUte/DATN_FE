import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { adminService } from '../../services/adminService';
import { UserProfile } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';

type FilterType = 'all' | 'active' | 'pro' | 'locked';

export default function AdminUsersScreen({ navigation }: any) {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const fetchUsers = useCallback(async () => {
    try {
      const res = await adminService.layDanhSachNguoiDung();
      if (res?.items) {
        setUsers(res.items);
      }
    } catch (err: any) {
      showToast(err.message || 'Không thể tải danh sách tài khoản');
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchUsers().finally(() => setLoading(false));
  }, [fetchUsers]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchUsers();
    setRefreshing(false);
  };

  const handleUpdateUser = async (
    target: UserProfile,
    patch: {
      vai_tro?: 'QUANTRIVIEN' | 'NGUOIDUNG';
      trang_thai?: 'HOATDONG' | 'CHAN';
      goi_dich_vu?: 'MIENPHI' | 'TRAPHI';
    },
    successMsg: string
  ) => {
    setUpdatingId(target.ma_nguoi_dung);
    try {
      const updated = await adminService.capNhatNguoiDung(target.ma_nguoi_dung, patch);
      setUsers((prev) =>
        prev.map((u) => (u.ma_nguoi_dung === updated.ma_nguoi_dung ? updated : u))
      );
      showToast(successMsg);
    } catch (err: any) {
      showToast(err.message || 'Thao tác thất bại');
    } finally {
      setUpdatingId(null);
    }
  };

  const totalCount = users.length;
  const proCount = users.filter((u) => u.goi_dich_vu === 'TRAPHI').length;
  const lockedCount = users.filter((u) => u.trang_thai === 'CHAN').length;

  const filteredUsers = users.filter((u) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.ho_ten.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.ma_nguoi_dung.toLowerCase().includes(q);

    const matchesFilter =
      activeFilter === 'all' ||
      (activeFilter === 'active' && u.trang_thai === 'HOATDONG') ||
      (activeFilter === 'pro' && u.goi_dich_vu === 'TRAPHI') ||
      (activeFilter === 'locked' && u.trang_thai === 'CHAN');

    return matchesSearch && matchesFilter;
  });

  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase() || 'U';
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* 1. TopAppBar */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            accessibilityLabel="Quay lại"
          >
            <Ionicons name="arrow-back" size={20} color="#bbcabf" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Quản lý Tài khoản</Text>
          <View style={styles.adminPill}>
            <Text style={styles.adminPillText}>ADMIN</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.shieldBtn}
          onPress={() => showToast('Trung tâm Bảo mật Admin đang hoạt động')}
        >
          <MaterialCommunityIcons name="shield-account" size={20} color="#4edea3" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4edea3" />
        }
      >
        {/* 2. KPI Summary Grid (3 columns) */}
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>TỔNG USER</Text>
            <Text style={styles.kpiValue}>{totalCount}</Text>
            <Text style={[styles.kpiSub, { color: '#4edea3' }]}>Hệ thống</Text>
          </View>

          <View style={[styles.kpiCard, { borderColor: 'rgba(16, 185, 129, 0.35)' }]}>
            <Text style={styles.kpiLabel}>GÓI PRO</Text>
            <Text style={[styles.kpiValue, { color: '#4edea3' }]}>{proCount}</Text>
            <Text style={styles.kpiSub}>Đang kích hoạt</Text>
          </View>

          <View style={[styles.kpiCard, { borderColor: 'rgba(255, 180, 171, 0.3)' }]}>
            <Text style={styles.kpiLabel}>BỊ KHÓA</Text>
            <Text style={[styles.kpiValue, { color: '#ffb4ab' }]}>{lockedCount}</Text>
            <Text style={[styles.kpiSub, { color: '#ffb4ab' }]}>Cần xem xét</Text>
          </View>
        </View>

        {/* 3. Search Bar */}
        <View style={styles.searchWrapper}>
          <Ionicons name="search" size={18} color="#bbcabf" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm theo tên, email hoặc ID người dùng..."
            placeholderTextColor="rgba(187, 202, 191, 0.6)"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#86948a" />
            </TouchableOpacity>
          )}
        </View>

        {/* 4. Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {[
            { key: 'all', label: `Tất cả (${totalCount})` },
            { key: 'active', label: 'Hoạt động' },
            { key: 'pro', label: 'Gói PRO' },
            { key: 'locked', label: 'Bị khóa' },
          ].map((chip) => {
            const active = activeFilter === chip.key;
            return (
              <TouchableOpacity
                key={chip.key}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setActiveFilter(chip.key as FilterType)}
              >
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {chip.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* 5. User Cards List */}
        {loading ? (
          <ActivityIndicator color="#4edea3" style={{ marginVertical: 30 }} />
        ) : filteredUsers.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="people-outline" size={32} color="#86948a" />
            <Text style={styles.emptyText}>Không tìm thấy tài khoản nào phù hợp.</Text>
          </View>
        ) : (
          filteredUsers.map((item) => {
            const isAdminRole = item.vai_tro === 'QUANTRIVIEN';
            const isPro = item.goi_dich_vu === 'TRAPHI';
            const isLocked = item.trang_thai === 'CHAN';
            const isSelf = currentUser?.ma_nguoi_dung === item.ma_nguoi_dung;
            const isBusy = updatingId === item.ma_nguoi_dung;

            return (
              <View
                key={item.ma_nguoi_dung}
                style={[
                  styles.userCard,
                  isLocked && { borderColor: 'rgba(255, 180, 171, 0.35)' },
                  isAdminRole && !isLocked && { borderColor: 'rgba(192, 193, 255, 0.3)' },
                ]}
              >
                <View style={styles.cardTopRow}>
                  <View style={styles.cardIdentity}>
                    <View
                      style={[
                        styles.avatarBox,
                        isLocked
                          ? styles.avatarLocked
                          : isAdminRole
                          ? styles.avatarAdmin
                          : isPro
                          ? styles.avatarPro
                          : styles.avatarFree,
                      ]}
                    >
                      <Text
                        style={[
                          styles.avatarText,
                          isLocked
                            ? { color: '#ffb4ab' }
                            : isAdminRole
                            ? { color: '#c0c1ff' }
                            : isPro
                            ? { color: '#4edea3' }
                            : { color: '#bec6e0' },
                        ]}
                      >
                        {getInitials(item.ho_ten)}
                      </Text>
                    </View>

                    <View style={{ flex: 1 }}>
                      <View style={styles.nameBadgeRow}>
                        <Text style={styles.userName} numberOfLines={1}>
                          {item.ho_ten}
                        </Text>

                        {isLocked ? (
                          <View style={[styles.planBadge, styles.badgeLocked]}>
                            <Text style={[styles.planBadgeText, { color: '#ffb4ab' }]}>
                              BỊ KHÓA
                            </Text>
                          </View>
                        ) : isAdminRole ? (
                          <View style={[styles.planBadge, styles.badgeAdmin]}>
                            <Text style={[styles.planBadgeText, { color: '#c0c1ff' }]}>
                              ADMIN
                            </Text>
                          </View>
                        ) : isPro ? (
                          <View style={[styles.planBadge, styles.badgePro]}>
                            <Text style={[styles.planBadgeText, { color: '#4edea3' }]}>
                              PRO
                            </Text>
                          </View>
                        ) : (
                          <View style={[styles.planBadge, styles.badgeFree]}>
                            <Text style={[styles.planBadgeText, { color: '#bec6e0' }]}>
                              FREE
                            </Text>
                          </View>
                        )}
                      </View>

                      <Text style={styles.userEmail} numberOfLines={1}>
                        {item.email}
                      </Text>
                      <Text style={styles.userMeta}>
                        {isAdminRole ? 'Quản trị viên • Toàn quyền' : 'User'} • Tham gia{' '}
                        {item.ngay_tao
                          ? new Date(item.ngay_tao).toLocaleDateString('vi-VN')
                          : ''}
                      </Text>
                    </View>
                  </View>

                  {!isLocked && (
                    <View style={styles.activePill}>
                      <View style={styles.activeDot} />
                      <Text style={styles.activePillText}>Hoạt động</Text>
                    </View>
                  )}
                </View>

                {/* Action Buttons */}
                <View style={styles.actionsRow}>
                  {isSelf ? (
                    <Text style={styles.selfNote}>Tài khoản Admin đang đăng nhập</Text>
                  ) : isBusy ? (
                    <ActivityIndicator size="small" color="#4edea3" />
                  ) : isLocked ? (
                    <TouchableOpacity
                      style={styles.unlockBtn}
                      onPress={() =>
                        handleUpdateUser(
                          item,
                          { trang_thai: 'HOATDONG' },
                          `Đã mở khóa tài khoản ${item.ho_ten}`
                        )
                      }
                    >
                      <Text style={styles.unlockBtnText}>Mở khóa</Text>
                    </TouchableOpacity>
                  ) : (
                    <>
                      <TouchableOpacity
                        style={isPro ? styles.downgradeBtn : styles.upgradeBtn}
                        onPress={() =>
                          handleUpdateUser(
                            item,
                            { goi_dich_vu: isPro ? 'MIENPHI' : 'TRAPHI' },
                            isPro
                              ? `Đã chuyển ${item.ho_ten} về gói MIENPHI`
                              : `Đã nâng cấp gói TRAPHI (PRO) cho ${item.ho_ten}`
                          )
                        }
                      >
                        <Text
                          style={
                            isPro ? styles.downgradeBtnText : styles.upgradeBtnText
                          }
                        >
                          {isPro ? 'Hạ FREE' : 'Nâng PRO'}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.roleBtn}
                        onPress={() =>
                          handleUpdateUser(
                            item,
                            {
                              vai_tro: isAdminRole ? 'NGUOIDUNG' : 'QUANTRIVIEN',
                            },
                            `Đã đổi quyền ${item.ho_ten} thành ${
                              isAdminRole ? 'User' : 'Admin'
                            }`
                          )
                        }
                      >
                        <Text style={styles.roleBtnText}>
                          {isAdminRole ? 'Hạ User' : 'Phân quyền'}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.lockBtn}
                        onPress={() =>
                          handleUpdateUser(
                            item,
                            { trang_thai: 'CHAN' },
                            `Đã khóa tài khoản ${item.ho_ten}`
                          )
                        }
                      >
                        <Text style={styles.lockBtnText}>Khóa</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {toastMsg && (
        <View style={styles.toastBox}>
          <Text style={styles.toastText}>{toastMsg}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f131c',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: 'rgba(15, 19, 28, 0.92)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(60, 74, 66, 0.25)',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(38, 42, 52, 0.6)',
  },
  headerTitle: {
    color: '#dfe2ef',
    fontSize: 18,
    fontWeight: '700',
  },
  adminPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(150, 153, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(192, 193, 255, 0.3)',
  },
  adminPillText: {
    color: '#c0c1ff',
    fontSize: 10,
    fontWeight: '700',
  },
  shieldBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 16,
  },
  kpiGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: 'rgba(28, 31, 41, 0.85)',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(60, 74, 66, 0.3)',
  },
  kpiLabel: {
    color: '#bbcabf',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  kpiValue: {
    color: '#dfe2ef',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 6,
  },
  kpiSub: {
    color: '#bbcabf',
    fontSize: 11,
    marginTop: 2,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    backgroundColor: '#181b25',
    borderRadius: 16,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(60, 74, 66, 0.4)',
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    color: '#dfe2ef',
    fontSize: 14,
  },
  filterRow: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#1c1f29',
    borderWidth: 1,
    borderColor: 'rgba(60, 74, 66, 0.3)',
  },
  filterChipActive: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  filterChipText: {
    color: '#bbcabf',
    fontSize: 12,
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#00422b',
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: '#1c1f29',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    gap: 10,
  },
  emptyText: {
    color: '#bbcabf',
    fontSize: 13,
  },
  userCard: {
    backgroundColor: 'rgba(28, 31, 41, 0.85)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(60, 74, 66, 0.35)',
    gap: 12,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  avatarBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  avatarPro: {
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  avatarFree: {
    backgroundColor: '#31353f',
    borderColor: 'rgba(60, 74, 66, 0.45)',
  },
  avatarAdmin: {
    backgroundColor: 'rgba(150, 153, 255, 0.2)',
    borderColor: 'rgba(192, 193, 255, 0.35)',
  },
  avatarLocked: {
    backgroundColor: 'rgba(147, 0, 10, 0.3)',
    borderColor: 'rgba(255, 180, 171, 0.3)',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '700',
  },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  userName: {
    color: '#dfe2ef',
    fontSize: 15,
    fontWeight: '700',
  },
  planBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgePro: {
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  badgeFree: {
    backgroundColor: 'rgba(63, 70, 92, 0.5)',
    borderColor: 'rgba(190, 198, 224, 0.2)',
  },
  badgeAdmin: {
    backgroundColor: 'rgba(150, 153, 255, 0.2)',
    borderColor: 'rgba(192, 193, 255, 0.35)',
  },
  badgeLocked: {
    backgroundColor: 'rgba(147, 0, 10, 0.4)',
    borderColor: 'rgba(255, 180, 171, 0.3)',
  },
  planBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  userEmail: {
    color: '#bbcabf',
    fontSize: 12,
    marginTop: 2,
  },
  userMeta: {
    color: '#86948a',
    fontSize: 11,
    marginTop: 2,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
  },
  activePillText: {
    color: '#4edea3',
    fontSize: 10,
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(60, 74, 66, 0.2)',
  },
  selfNote: {
    color: '#86948a',
    fontSize: 11,
    fontStyle: 'italic',
  },
  upgradeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  upgradeBtnText: {
    color: '#4edea3',
    fontSize: 12,
    fontWeight: '700',
  },
  downgradeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(63, 70, 92, 0.45)',
    borderWidth: 1,
    borderColor: 'rgba(190, 198, 224, 0.25)',
  },
  downgradeBtnText: {
    color: '#bec6e0',
    fontSize: 12,
    fontWeight: '600',
  },
  roleBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#262a34',
  },
  roleBtnText: {
    color: '#dfe2ef',
    fontSize: 12,
    fontWeight: '600',
  },
  lockBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(147, 0, 10, 0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255, 180, 171, 0.25)',
  },
  lockBtnText: {
    color: '#ffb4ab',
    fontSize: 12,
    fontWeight: '700',
  },
  unlockBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#10b981',
  },
  unlockBtnText: {
    color: '#00422b',
    fontSize: 12,
    fontWeight: '700',
  },
  toastBox: {
    position: 'absolute',
    bottom: 24,
    alignSelf: 'center',
    backgroundColor: '#31353f',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(60, 74, 66, 0.5)',
  },
  toastText: {
    color: '#dfe2ef',
    fontSize: 12,
    fontWeight: '600',
  },
});
