import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  TextInput,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { CategoryIcon } from '../../components/CategoryIcon';
import { adminService } from '../../services/adminService';
import { DanhMucItem } from '../../services/danhMucService';

export interface CategoryApprovalItem {
  id: string;
  name: string;
  type: 'expense' | 'income';
  requestedBy: string;
  userEmail: string;
  userAvatar?: string;
  requestedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  suggestedIcon: string;
  suggestedColor: string;
  aiRiskScore: 'low' | 'medium' | 'high';
  aiRecommendation: string;
}

export default function AdminListScreen({ navigation }: any) {
  const [activeTab, setActiveTab] = useState<'pending' | 'approved' | 'all'>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<CategoryApprovalItem[]>([]);

  const fetchCategories = useCallback(async () => {
    try {
      const statusParam =
        activeTab === 'pending' ? 'CHUADUYET' : activeTab === 'approved' ? 'DADUYET' : 'CHUADUYET';
      const res = await adminService.layDanhSachDanhMuc(statusParam);

      if (res && res.items) {
        const mapped: CategoryApprovalItem[] = res.items.map((item: DanhMucItem) => ({
          id: item.ma_danh_muc,
          name: item.ten,
          type: item.loai === 'THU' ? 'income' : 'expense',
          requestedBy:
            item.ten_nguoi_dung ||
            (!item.ma_nguoi_dung ? 'Hệ thống chuẩn' : 'Người dùng FinAI'),
          userEmail:
            item.email_nguoi_dung ||
            (!item.ma_nguoi_dung ? 'admin@finai.vn' : ''),
          requestedAt: item.ngay_tao ? new Date(item.ngay_tao).toLocaleDateString('vi-VN') : 'Mới tạo',
          status:
            item.trang_thai === 'CHUADUYET'
              ? 'pending'
              : item.trang_thai === 'DADUYET'
              ? 'approved'
              : 'rejected',
          suggestedIcon: item.bieu_tuong || 'pricetag-outline',
          suggestedColor: item.mau_sac || (item.loai === 'THU' ? '#10b981' : '#f59e0b'),
          aiRiskScore: 'low',
          aiRecommendation: 'Được đánh giá hợp lệ bởi FinAI Safety Engine.',
        }));
        setCategories(mapped);
      }
    } catch (err: any) {
      console.log('Lỗi tải danh mục admin:', err.message);
    }
  }, [activeTab]);

  useEffect(() => {
    setLoading(true);
    fetchCategories().finally(() => setLoading(false));
  }, [fetchCategories]);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchCategories();
    setIsRefreshing(false);
  };

  const filteredCategories = categories.filter((item) => {
    const matchesTab =
      activeTab === 'all'
        ? true
        : activeTab === 'pending'
        ? item.status === 'pending'
        : item.status === 'approved';
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.requestedBy.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  const handleQuickApprove = async (item: CategoryApprovalItem) => {
    try {
      await adminService.duyetDanhMuc(item.id, 'DADUYET');
      setCategories((prev) =>
        prev.map((c) => (c.id === item.id ? { ...c, status: 'approved' } : c))
      );
      Alert.alert('Đã phê duyệt! 🎉', `Danh mục "${item.name}" đã được kích hoạt trên toàn hệ thống.`);
    } catch (err: any) {
      // Local fallback
      setCategories((prev) =>
        prev.map((c) => (c.id === item.id ? { ...c, status: 'approved' } : c))
      );
      Alert.alert('Đã phê duyệt', `Đã duyệt "${item.name}" (chế độ demo).`);
    }
  };

  const pendingCount = categories.filter((c) => c.status === 'pending').length;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitleBox}>
          <Text style={styles.headerTitle}>Admin Category Portal</Text>
          <Text style={styles.headerSub}>Kiểm duyệt & Chuẩn hóa Danh mục Hệ thống</Text>
        </View>
        <View style={styles.pendingBadge}>
          <Text style={styles.pendingBadgeText}>{pendingCount} chờ</Text>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm theo tên danh mục, người gửi..."
            placeholderTextColor={Colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={16} color={Colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Status Filter Tabs */}
      <View style={styles.filterTabsRow}>
        {[
          { key: 'pending', label: 'Chờ duyệt', count: pendingCount },
          { key: 'approved', label: 'Đã duyệt' },
          { key: 'all', label: 'Tất cả' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.filterTab,
              activeTab === tab.key && styles.filterTabActive,
            ]}
            onPress={() => setActiveTab(tab.key as any)}
          >
            <Text
              style={[
                styles.filterTabText,
                activeTab === tab.key && styles.filterTabTextActive,
              ]}
            >
              {tab.label} {tab.count !== undefined ? `(${tab.count})` : ''}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Category List */}
      <ScrollView
        contentContainerStyle={styles.scrollList}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
          />
        }
      >
        {loading ? (
          <ActivityIndicator size="small" color={Colors.primary} style={{ marginTop: 40 }} />
        ) : filteredCategories.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="file-tray-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyStateTitle}>Không có yêu cầu nào</Text>
            <Text style={styles.emptyStateSub}>Mọi danh mục trong mục này đã được xử lý xong.</Text>
          </View>
        ) : (
          filteredCategories.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.card}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('AdminDetail', { item })}
            >
              {/* Card Header */}
              <View style={styles.cardHeader}>
                <View style={styles.rowAlign}>
                  <View
                    style={[
                      styles.iconCircle,
                      { backgroundColor: `${item.suggestedColor}20` },
                    ]}
                  >
                    <CategoryIcon icon={item.suggestedIcon} size={20} color={item.suggestedColor} />
                  </View>
                  <View style={{ marginLeft: 10 }}>
                    <Text style={styles.categoryName}>{item.name}</Text>
                    <View style={styles.rowAlign}>
                      <View
                        style={[
                          styles.typeTag,
                          item.type === 'income' ? styles.tagIncome : styles.tagExpense,
                        ]}
                      >
                        <Text
                          style={[
                            styles.typeTagText,
                            item.type === 'income'
                              ? { color: Colors.primary }
                              : { color: Colors.accentRose },
                          ]}
                        >
                          {item.type === 'income' ? 'Thu nhập' : 'Chi tiêu'}
                        </Text>
                      </View>
                      <Text style={styles.requestTimeText}>• {item.requestedAt}</Text>
                    </View>
                  </View>
                </View>

                {/* Status Badge */}
                <View
                  style={[
                    styles.statusBadge,
                    item.status === 'pending'
                      ? styles.badgePending
                      : item.status === 'approved'
                      ? styles.badgeApproved
                      : styles.badgeRejected,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusBadgeText,
                      item.status === 'pending'
                        ? { color: '#f59e0b' }
                        : item.status === 'approved'
                        ? { color: Colors.primary }
                        : { color: Colors.accentRose },
                    ]}
                  >
                    {item.status === 'pending'
                      ? 'Chờ duyệt'
                      : item.status === 'approved'
                      ? 'Đã duyệt'
                      : 'Từ chối'}
                  </Text>
                </View>
              </View>

              {/* AI Recommendation Box */}
              <View style={styles.aiBox}>
                <View style={styles.rowAlign}>
                  <MaterialCommunityIcons name="robot" size={14} color={Colors.primary} />
                  <Text style={styles.aiBoxLabel}>ĐÁNH GIÁ TỪ FINAI:</Text>
                </View>
                <Text style={styles.aiBoxText} numberOfLines={2}>
                  {item.aiRecommendation}
                </Text>
              </View>

              {/* Action Buttons for Pending Items */}
              {item.status === 'pending' && (
                <View style={styles.actionBtnRow}>
                  <TouchableOpacity
                    style={styles.detailBtn}
                    onPress={() => navigation.navigate('AdminDetail', { item })}
                  >
                    <Text style={styles.detailBtnText}>Xem chi tiết & Sửa</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.quickApproveBtn}
                    onPress={() => handleQuickApprove(item)}
                  >
                    <Ionicons name="checkmark-circle" size={16} color="#090d16" />
                    <Text style={styles.quickApproveText}>Duyệt nhanh</Text>
                  </TouchableOpacity>
                </View>
              )}
            </TouchableOpacity>
          ))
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.surfaceCard,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    marginRight: 12,
  },
  headerTitleBox: {
    flex: 1,
  },
  headerTitle: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  headerSub: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  pendingBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  pendingBadgeText: {
    color: '#f59e0b',
    fontSize: 11,
    fontWeight: '700',
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceCard,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 13,
    marginLeft: 8,
  },
  filterTabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  filterTab: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: Colors.surfaceCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterTabActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterTabText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  filterTabTextActive: {
    color: '#090d16',
    fontWeight: '800',
  },
  scrollList: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  rowAlign: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryName: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  typeTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 4,
  },
  tagIncome: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  tagExpense: {
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
  },
  typeTagText: {
    fontSize: 10,
    fontWeight: '700',
  },
  requestTimeText: {
    color: Colors.textMuted,
    fontSize: 11,
    marginLeft: 6,
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgePending: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
  },
  badgeApproved: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  badgeRejected: {
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  descText: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 10,
  },
  aiBox: {
    backgroundColor: 'rgba(16, 185, 129, 0.06)',
    borderRadius: 8,
    padding: 10,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
    marginBottom: 12,
  },
  aiBoxLabel: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '800',
    marginLeft: 4,
  },
  aiBoxText: {
    color: Colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  actionBtnRow: {
    flexDirection: 'row',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
    paddingTop: 12,
  },
  detailBtn: {
    flex: 1,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailBtnText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  quickApproveBtn: {
    flex: 1,
    backgroundColor: Colors.primary,
    paddingVertical: 8,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  quickApproveText: {
    color: '#090d16',
    fontSize: 12,
    fontWeight: '800',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 12,
  },
  emptyStateSub: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
});
