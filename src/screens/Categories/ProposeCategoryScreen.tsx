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
  Alert,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { CategoryIcon } from '../../components/CategoryIcon';
import { danhMucService, DanhMucItem } from '../../services/danhMucService';
import { getAuthToken } from '../../services/api';

const ICON_OPTIONS = [
  { name: 'logo-bitcoin', label: 'Bitcoin' },
  { name: 'wallet-outline', label: 'Ví' },
  { name: 'cart-outline', label: 'Giỏ hàng' },
  { name: 'cafe-outline', label: 'Cà phê' },
  { name: 'paw-outline', label: 'Thú cưng' },
  { name: 'school-outline', label: 'Học tập' },
];

const COLOR_OPTIONS = [
  { hex: '#10b981', label: 'Emerald' },
  { hex: '#38bdf8', label: 'Sky' },
  { hex: '#f59e0b', label: 'Amber' },
  { hex: '#ec4899', label: 'Pink' },
  { hex: '#818cf8', label: 'Indigo' },
  { hex: '#f43f5e', label: 'Rose' },
];

export default function ProposeCategoryScreen({ navigation }: any) {
  const [categoryType, setCategoryType] = useState<'CHI' | 'THU'>('CHI');
  const [name, setName] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('logo-bitcoin');
  const [selectedColor, setSelectedColor] = useState('#f59e0b');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [existingCategories, setExistingCategories] = useState<DanhMucItem[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchCategories = useCallback(async () => {
    if (!getAuthToken()) return;
    setLoadingRecent(true);
    try {
      const list = await danhMucService.layDanhSach();
      setExistingCategories(list || []);
    } catch (_) {
      // Bỏ qua nếu lỗi mạng
    } finally {
      setLoadingRecent(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const trimmedName = name.trim();
  const duplicateMatch = trimmedName
    ? existingCategories.find(
        (c) =>
          c.ten.trim().toLowerCase() === trimmedName.toLowerCase() &&
          c.loai === categoryType
      )
    : undefined;

  const recentProposals = existingCategories
    .filter((c) => c.trang_thai === 'CHUADUYET' || c.trang_thai === 'TUCHOI' || c.ma_nguoi_dung)
    .slice(0, 6);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const handleSubmit = async () => {
    if (!trimmedName) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập tên danh mục muốn đề xuất.');
      return;
    }
    if (duplicateMatch) {
      Alert.alert(
        'Danh mục đã tồn tại',
        `Danh mục "${duplicateMatch.ten}" (${duplicateMatch.loai === 'CHI' ? 'Khoản Chi' : 'Khoản Thu'}) đã có trong hệ thống.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await danhMucService.taoDanhMuc({
        ten: trimmedName,
        loai: categoryType,
        bieu_tuong: selectedIcon,
      });
      setName('');
      await fetchCategories();
      showToast('Đã gửi đề xuất danh mục thành công!');
    } catch (err: any) {
      Alert.alert('Gửi đề xuất thất bại', err.message || 'Không thể gửi đề xuất danh mục lúc này.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const typeLabel = categoryType === 'CHI' ? 'Khoản Chi' : 'Khoản Thu';

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* 1. TopAppBar */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerIconBtn}
          onPress={() => navigation.goBack()}
          accessibilityLabel="Quay lại"
        >
          <Ionicons name="arrow-back" size={20} color="#bbcabf" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Đề xuất danh mục mới</Text>

        <TouchableOpacity
          style={styles.headerIconBtn}
          onPress={() => navigation.navigate('MainTabs', { screen: 'Trợ lý AI' })}
          accessibilityLabel="Trợ lý FinAI"
        >
          <Ionicons name="sparkles" size={20} color="#4edea3" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* 2. Thẻ Xem trước trực tiếp (Live Preview) */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionLabel}>XEM TRƯỚC HIỂN THỊ</Text>
          <View style={styles.previewCard}>
            <View
              style={[
                styles.previewGlow,
                { backgroundColor: selectedColor },
              ]}
            />
            <View style={styles.previewLeft}>
              <View
                style={[
                  styles.previewIconBox,
                  { backgroundColor: `${selectedColor}29` },
                ]}
              >
                <Ionicons
                  name={selectedIcon as any}
                  size={24}
                  color={selectedColor}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.previewName} numberOfLines={1}>
                  {trimmedName || 'Tên danh mục mới'}
                </Text>
                <Text style={styles.previewSubtitle} numberOfLines={1}>
                  {typeLabel} • Đề xuất cá nhân
                </Text>
              </View>
            </View>

            <View style={styles.pendingPill}>
              <View style={styles.pendingDot} />
              <Text style={styles.pendingPillText}>Chờ duyệt</Text>
            </View>
          </View>
        </View>

        {/* 3. Chọn Loại danh mục */}
        <View style={styles.segmentContainer}>
          <TouchableOpacity
            style={[
              styles.segmentBtn,
              categoryType === 'CHI' && styles.segmentBtnActive,
            ]}
            onPress={() => setCategoryType('CHI')}
            activeOpacity={0.85}
          >
            <Text
              style={[
                styles.segmentBtnText,
                categoryType === 'CHI' && styles.segmentBtnTextActive,
              ]}
            >
              Khoản Chi
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.segmentBtn,
              categoryType === 'THU' && styles.segmentBtnActive,
            ]}
            onPress={() => setCategoryType('THU')}
            activeOpacity={0.85}
          >
            <Text
              style={[
                styles.segmentBtnText,
                categoryType === 'THU' && styles.segmentBtnTextActive,
              ]}
            >
              Khoản Thu
            </Text>
          </TouchableOpacity>
        </View>

        {/* 4. Form thiết lập danh mục */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionLabel}>TÊN DANH MỤC</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Nhập tên danh mục (vd: Đầu tư Tiền số & Crypto)..."
            placeholderTextColor="rgba(187, 202, 191, 0.5)"
            value={name}
            onChangeText={setName}
            maxLength={100}
          />
        </View>

        {/* Lưới chọn BIỂU TƯỢNG (ICON) */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionLabel}>BIỂU TƯỢNG (ICON)</Text>
          <View style={styles.iconGrid}>
            {ICON_OPTIONS.map((item) => {
              const active = selectedIcon === item.name;
              return (
                <TouchableOpacity
                  key={item.name}
                  style={[
                    styles.iconTile,
                    active && styles.iconTileActive,
                  ]}
                  onPress={() => setSelectedIcon(item.name)}
                  accessibilityLabel={item.label}
                >
                  <Ionicons
                    name={item.name as any}
                    size={22}
                    color={active ? '#4edea3' : '#bbcabf'}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Hàng chọn MÃ MÀU ĐẶC TRƯNG */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionLabel}>MÃ MÀU ĐẶC TRƯNG</Text>
          <View style={styles.colorRow}>
            {COLOR_OPTIONS.map((c) => {
              const active = selectedColor === c.hex;
              return (
                <TouchableOpacity
                  key={c.hex}
                  style={[
                    styles.colorCircle,
                    { backgroundColor: c.hex },
                    active && styles.colorCircleActive,
                  ]}
                  onPress={() => setSelectedColor(c.hex)}
                  accessibilityLabel={c.label}
                >
                  {active && (
                    <Ionicons name="checkmark" size={18} color="#0f131c" />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 5. Thẻ kiểm tra nhanh FinAI Copilot */}
        <View
          style={[
            styles.copilotCard,
            duplicateMatch && styles.copilotCardWarning,
          ]}
        >
          <View
            style={[
              styles.copilotIconBox,
              duplicateMatch && { backgroundColor: 'rgba(245, 158, 11, 0.2)' },
            ]}
          >
            <MaterialCommunityIcons
              name={duplicateMatch ? 'alert-circle-outline' : 'shield-check-outline'}
              size={20}
              color={duplicateMatch ? '#f59e0b' : '#4edea3'}
            />
          </View>
          <Text style={styles.copilotText}>
            <Text style={{ fontWeight: '700', color: duplicateMatch ? '#f59e0b' : '#4edea3' }}>
              FinAI Copilot:{' '}
            </Text>
            {duplicateMatch
              ? `Phát hiện danh mục "${duplicateMatch.ten}" đã tồn tại trong danh sách ${typeLabel}. Vui lòng chọn tên khác.`
              : 'Không phát hiện trùng lặp với các danh mục hiện có. Đủ điều kiện gửi quản trị viên phê duyệt.'}
          </Text>
        </View>

        {/* 6. Nút CTA chính */}
        <TouchableOpacity
          style={[
            styles.submitBtn,
            (isSubmitting || Boolean(duplicateMatch)) && { opacity: 0.65 },
          ]}
          onPress={handleSubmit}
          disabled={isSubmitting || Boolean(duplicateMatch)}
          activeOpacity={0.85}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#00422b" />
          ) : (
            <>
              <Ionicons name="send" size={18} color="#00422b" />
              <Text style={styles.submitBtnText}>Gửi Đề Xuất Phê Duyệt</Text>
            </>
          )}
        </TouchableOpacity>

        {/* 7. Khu vực ĐỀ XUẤT GẦN ĐÂY CỦA BẠN */}
        <View style={[styles.sectionBlock, { marginTop: 4 }]}>
          <Text style={styles.sectionLabel}>ĐỀ XUẤT GẦN ĐÂY CỦA BẠN</Text>

          {loadingRecent ? (
            <ActivityIndicator color="#4edea3" style={{ marginVertical: 12 }} />
          ) : recentProposals.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                Bạn chưa có đề xuất danh mục nào. Hãy tạo đề xuất đầu tiên ở trên!
              </Text>
            </View>
          ) : (
            <View style={styles.recentGrid}>
              {recentProposals.map((item) => {
                const isPending = item.trang_thai === 'CHUADUYET';
                const isRejected = item.trang_thai === 'TUCHOI';
                const badgeBg = isPending
                  ? 'rgba(245, 158, 11, 0.14)'
                  : isRejected
                  ? 'rgba(244, 63, 94, 0.14)'
                  : 'rgba(16, 185, 129, 0.15)';
                const badgeColor = isPending
                  ? '#f59e0b'
                  : isRejected
                  ? '#f43f5e'
                  : '#4edea3';
                const badgeText = isPending
                  ? 'Chờ duyệt'
                  : isRejected
                  ? 'Từ chối'
                  : 'Đã duyệt';

                return (
                  <View key={item.ma_danh_muc} style={styles.recentCard}>
                    <View style={styles.recentCardTop}>
                      <View
                        style={[
                          styles.recentIconBox,
                          {
                            backgroundColor: isPending
                              ? '#262a34'
                              : 'rgba(16, 185, 129, 0.15)',
                          },
                        ]}
                      >
                        <CategoryIcon
                          icon={item.bieu_tuong}
                          size={18}
                          color={badgeColor}
                        />
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: badgeBg }]}>
                        <Text style={[styles.statusBadgeText, { color: badgeColor }]}>
                          {badgeText}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.recentName} numberOfLines={1}>
                      {item.ten}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Toast Notification */}
      {toastMessage && (
        <View style={styles.toastBox}>
          <Ionicons name="checkmark-circle" size={18} color="#4edea3" />
          <Text style={styles.toastText}>{toastMessage}</Text>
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
    paddingVertical: 12,
    backgroundColor: 'rgba(15, 19, 28, 0.9)',
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(38, 42, 52, 0.5)',
  },
  headerTitle: {
    color: '#dfe2ef',
    fontSize: 18,
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 40,
    gap: 20,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionLabel: {
    color: '#bbcabf',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  previewCard: {
    backgroundColor: 'rgba(24, 27, 37, 0.85)',
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    overflow: 'hidden',
  },
  previewGlow: {
    position: 'absolute',
    left: -20,
    top: -20,
    width: 96,
    height: 96,
    borderRadius: 48,
    opacity: 0.16,
  },
  previewLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  previewIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewName: {
    color: '#dfe2ef',
    fontSize: 16,
    fontWeight: '600',
  },
  previewSubtitle: {
    color: '#bbcabf',
    fontSize: 12,
    marginTop: 2,
  },
  pendingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  pendingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#f59e0b',
  },
  pendingPillText: {
    color: '#f59e0b',
    fontSize: 10,
    fontWeight: '700',
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: '#181b25',
    borderRadius: 999,
    padding: 4,
    borderWidth: 1,
    borderColor: 'rgba(60, 74, 66, 0.25)',
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: '#10b981',
  },
  segmentBtnText: {
    color: '#bbcabf',
    fontSize: 12,
    fontWeight: '600',
  },
  segmentBtnTextActive: {
    color: '#00422b',
    fontWeight: '700',
  },
  textInput: {
    height: 54,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: '#181b25',
    borderWidth: 1,
    borderColor: 'rgba(60, 74, 66, 0.35)',
    color: '#dfe2ef',
    fontSize: 14,
  },
  iconGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  iconTile: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 16,
    backgroundColor: '#181b25',
    borderWidth: 1,
    borderColor: 'rgba(60, 74, 66, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconTileActive: {
    backgroundColor: '#262a34',
    borderWidth: 2,
    borderColor: '#4edea3',
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#181b25',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(60, 74, 66, 0.25)',
  },
  colorCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorCircleActive: {
    borderWidth: 2,
    borderColor: '#dfe2ef',
  },
  textArea: {
    minHeight: 84,
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#181b25',
    borderWidth: 1,
    borderColor: 'rgba(60, 74, 66, 0.35)',
    color: '#dfe2ef',
    fontSize: 14,
  },
  copilotCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(16, 185, 129, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(78, 222, 163, 0.25)',
  },
  copilotCardWarning: {
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  copilotIconBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  copilotText: {
    flex: 1,
    color: '#dfe2ef',
    fontSize: 12,
    lineHeight: 18,
  },
  submitBtn: {
    width: '100%',
    paddingVertical: 16,
    borderRadius: 999,
    backgroundColor: '#10b981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitBtnText: {
    color: '#00422b',
    fontSize: 15,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: '#181b25',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  emptyText: {
    color: '#bbcabf',
    fontSize: 12,
    textAlign: 'center',
  },
  recentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  recentCard: {
    width: '48%',
    backgroundColor: 'rgba(24, 27, 37, 0.85)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    gap: 10,
  },
  recentCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  recentIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  recentName: {
    color: '#dfe2ef',
    fontSize: 14,
    fontWeight: '600',
  },
  toastBox: {
    position: 'absolute',
    bottom: 24,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: '#262a34',
    borderWidth: 1,
    borderColor: 'rgba(78, 222, 163, 0.45)',
  },
  toastText: {
    color: '#dfe2ef',
    fontSize: 13,
    fontWeight: '600',
  },
});
