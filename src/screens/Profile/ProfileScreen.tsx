import React, { useState } from 'react';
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
  Switch,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';

export default function ProfileScreen({ navigation }: any) {
  const { user, logout } = useAuth();

  const [changePassModal, setChangePassModal] = useState(false);
  const [logoutModal, setLogoutModal] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPass, setIsChangingPass] = useState(false);

  const [biometricEnabled, setBiometricEnabled] = useState(true);
  const [aiNotifEnabled, setAiNotifEnabled] = useState(true);

  // Generate initials for avatar
  const getInitials = (name?: string) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const handleChangePassword = async () => {
    if (!oldPassword || !newPassword || !confirmPassword) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ các trường thông tin');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Lỗi', 'Mật khẩu mới và xác nhận mật khẩu không khớp');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Lỗi', 'Mật khẩu mới phải có tối thiểu 6 ký tự');
      return;
    }

    setIsChangingPass(true);
    try {
      await authService.doiMatKhau(oldPassword, newPassword);
      Alert.alert('Thành công', 'Đã cập nhật mật khẩu mới thành công!');
      setChangePassModal(false);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      Alert.alert('Lỗi đổi mật khẩu', err.message || 'Mật khẩu hiện tại không đúng.');
    } finally {
      setIsChangingPass(false);
    }
  };

  const handleLogout = () => {
    setLogoutModal(true);
  };

  const confirmLogout = () => {
    setLogoutModal(false);
    logout();
  };

  const isAdmin = user?.vai_tro === 'QUANTRIVIEN';

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Hồ Sơ & Cài Đặt</Text>
        <TouchableOpacity style={styles.settingIconBtn} onPress={() => Alert.alert('Thông tin ứng dụng', 'FinAI Mobile v2.4.0')}>
          <Ionicons name="settings-outline" size={20} color={Colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* User Card */}
        <View style={styles.userProfileCard}>
          <View style={styles.avatarLarge}>
            <Text style={styles.avatarInitial}>{getInitials(user?.ho_ten)}</Text>
            <View style={styles.proShield}>
              <Ionicons name="shield-checkmark" size={14} color="#090d16" />
            </View>
          </View>

          <View style={styles.userInfoCol}>
            <View style={styles.rowAlign}>
              <Text style={styles.userName}>{user?.ho_ten || 'Người dùng FinAI'}</Text>
              <View style={[styles.proPill, isAdmin && { backgroundColor: '#818cf8' }]}>
                <Text style={styles.proPillText}>{isAdmin ? 'ADMIN' : 'PRO'}</Text>
              </View>
            </View>
            <Text style={styles.userEmail}>{user?.email || 'user@finai.vn'}</Text>
            <Text style={styles.userJoined}>
              Tham gia: {user?.ngay_tao ? new Date(user.ngay_tao).toLocaleDateString('vi-VN') : '2024'}
            </Text>
          </View>
        </View>

        {/* Pro Membership Banner */}
        <View style={styles.vipBanner}>
          <View style={styles.rowBetween}>
            <View style={styles.rowAlign}>
              <MaterialCommunityIcons name="crown" size={22} color="#fbbf24" />
              <View style={{ marginLeft: 8 }}>
                <Text style={styles.vipTitle}>Gói FinAI Platinum Unlimited</Text>
                <Text style={styles.vipSub}>Mở khóa AI Streaming & OCR Hóa đơn</Text>
              </View>
            </View>
            <View style={styles.activeBadge}>
              <Text style={styles.activeBadgeText}>Đang hoạt động</Text>
            </View>
          </View>
        </View>

        {/* Section 1: Security & Account */}
        <Text style={styles.sectionTitle}>TÀI KHOẢN & BẢO MẬT</Text>
        <View style={styles.menuGroup}>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => setChangePassModal(true)}
          >
            <View style={styles.rowAlign}>
              <View style={[styles.menuIconBox, { backgroundColor: 'rgba(56, 189, 248, 0.15)' }]}>
                <Ionicons name="key-outline" size={18} color={Colors.secondary} />
              </View>
              <Text style={styles.menuItemText}>Đổi mật khẩu tài khoản</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.menuItem}>
            <View style={styles.rowAlign}>
              <View style={[styles.menuIconBox, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
                <Ionicons name="finger-print-outline" size={18} color={Colors.primary} />
              </View>
              <Text style={styles.menuItemText}>Đăng nhập sinh trắc học (FaceID/Vân tay)</Text>
            </View>
            <Switch
              value={biometricEnabled}
              onValueChange={setBiometricEnabled}
              trackColor={{ false: Colors.border, true: Colors.primary }}
              thumbColor="#ffffff"
            />
          </View>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate('Wallets')}
          >
            <View style={styles.rowAlign}>
              <View style={[styles.menuIconBox, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
                <Ionicons name="wallet-outline" size={18} color="#f59e0b" />
              </View>
              <Text style={styles.menuItemText}>Quản lý danh sách Ví & Tài khoản</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Section 2: Preferences & AI Settings */}
        <Text style={styles.sectionTitle}>TRỢ LÝ AI & TÙY CHỈNH</Text>
        <View style={styles.menuGroup}>
          <View style={styles.menuItem}>
            <View style={styles.rowAlign}>
              <View style={[styles.menuIconBox, { backgroundColor: 'rgba(168, 85, 247, 0.15)' }]}>
                <MaterialCommunityIcons name="brain" size={18} color="#a855f7" />
              </View>
              <Text style={styles.menuItemText}>Cảnh báo thông minh từ FinAI</Text>
            </View>
            <Switch
              value={aiNotifEnabled}
              onValueChange={setAiNotifEnabled}
              trackColor={{ false: Colors.border, true: Colors.primary }}
              thumbColor="#ffffff"
            />
          </View>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate('Notifications')}
          >
            <View style={styles.rowAlign}>
              <View style={[styles.menuIconBox, { backgroundColor: 'rgba(236, 72, 153, 0.15)' }]}>
                <Ionicons name="notifications-outline" size={18} color="#ec4899" />
              </View>
              <Text style={styles.menuItemText}>Lịch sử thông báo hệ thống</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate('ProposeCategory')}
          >
            <View style={styles.rowAlign}>
              <View style={[styles.menuIconBox, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
                <Ionicons name="pricetags-outline" size={18} color={Colors.primary} />
              </View>
              <View>
                <Text style={styles.menuItemText}>Đề xuất danh mục mới</Text>
                <Text style={styles.menuSubText}>Tạo danh mục thu/chi riêng gửi Admin duyệt</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Section 3: Admin & Danger Zone */}
        <Text style={styles.sectionTitle}>HỆ THỐNG & ĐĂNG XUẤT</Text>
        <View style={styles.menuGroup}>
          {isAdmin && (
            <>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => navigation.navigate('AdminList')}
              >
                <View style={styles.rowAlign}>
                  <View style={[styles.menuIconBox, { backgroundColor: 'rgba(56, 189, 248, 0.15)' }]}>
                    <MaterialCommunityIcons name="shield-account-outline" size={18} color={Colors.secondary} />
                  </View>
                  <View>
                    <Text style={styles.menuItemText}>Cổng Quản Trị Viên (Admin)</Text>
                    <Text style={styles.menuSubText}>Phê duyệt danh mục toàn hệ thống</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => navigation.navigate('AdminUsers')}
              >
                <View style={styles.rowAlign}>
                  <View style={[styles.menuIconBox, { backgroundColor: 'rgba(192, 193, 255, 0.15)' }]}>
                    <Ionicons name="people-outline" size={18} color="#c0c1ff" />
                  </View>
                  <View>
                    <Text style={styles.menuItemText}>Quản lý Tài khoản (Users & PRO)</Text>
                    <Text style={styles.menuSubText}>Cấp gói PRO, phân quyền & khóa tài khoản</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
              </TouchableOpacity>
            </>
          )}

          <TouchableOpacity style={styles.menuItem} onPress={handleLogout}>
            <View style={styles.rowAlign}>
              <View style={[styles.menuIconBox, { backgroundColor: 'rgba(244, 63, 94, 0.15)' }]}>
                <Ionicons name="log-out-outline" size={18} color={Colors.accentRose} />
              </View>
              <Text style={[styles.menuItemText, { color: Colors.accentRose }]}>
                Đăng xuất tài khoản
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.accentRose} />
          </TouchableOpacity>
        </View>

        <Text style={styles.appVersionText}>FinAI Version 2.4.0 (Build 50) • Mã hóa AES-256</Text>
      </ScrollView>

      {/* Modal Đổi mật khẩu */}
      <Modal
        visible={changePassModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setChangePassModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Đổi Mật Khẩu Tài Khoản</Text>
              <TouchableOpacity onPress={() => setChangePassModal(false)}>
                <Ionicons name="close" size={20} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalInputLabel}>MẬT KHẨU HIỆN TẠI</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Nhập mật khẩu đang dùng"
              placeholderTextColor={Colors.textMuted}
              secureTextEntry
              value={oldPassword}
              onChangeText={setOldPassword}
            />

            <Text style={styles.modalInputLabel}>MẬT KHẨU MỚI</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Tối thiểu 6 ký tự"
              placeholderTextColor={Colors.textMuted}
              secureTextEntry
              value={newPassword}
              onChangeText={setNewPassword}
            />

            <Text style={styles.modalInputLabel}>XÁC NHẬN MẬT KHẨU MỚI</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Nhập lại mật khẩu mới"
              placeholderTextColor={Colors.textMuted}
              secureTextEntry
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />

            <TouchableOpacity
              style={[styles.modalSubmitBtn, isChangingPass && { opacity: 0.7 }]}
              onPress={handleChangePassword}
              disabled={isChangingPass}
            >
              {isChangingPass ? (
                <ActivityIndicator color="#090d16" />
              ) : (
                <Text style={styles.modalSubmitText}>Lưu mật khẩu mới</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Xác nhận Đăng xuất (Hoạt động trên cả Web & Mobile) */}
      <Modal
        visible={logoutModal}
        transparent
        animationType="fade"
        onRequestClose={() => setLogoutModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Đăng xuất tài khoản</Text>
              <TouchableOpacity onPress={() => setLogoutModal(false)}>
                <Ionicons name="close" size={22} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            <Text style={{ color: Colors.textMuted, fontSize: 14, lineHeight: 20, marginBottom: 20 }}>
              Bạn có chắc chắn muốn đăng xuất khỏi phiên làm việc này?
            </Text>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={[styles.modalSubmitBtn, { flex: 1, backgroundColor: '#334155', marginTop: 0 }]}
                onPress={() => setLogoutModal(false)}
              >
                <Text style={[styles.modalSubmitText, { color: '#fff' }]}>Hủy</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalSubmitBtn, { flex: 1, backgroundColor: Colors.accentRose, marginTop: 0 }]}
                onPress={confirmLogout}
              >
                <Text style={[styles.modalSubmitText, { color: '#fff' }]}>Đăng xuất</Text>
              </TouchableOpacity>
            </View>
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
  settingIconBtn: {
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
    paddingTop: 16,
    paddingBottom: 95,
  },
  userProfileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceCard,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 14,
  },
  avatarLarge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    marginRight: 14,
  },
  avatarInitial: {
    color: '#090d16',
    fontSize: 22,
    fontWeight: '900',
  },
  proShield: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#fbbf24',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.surfaceCard,
  },
  userInfoCol: {
    flex: 1,
  },
  rowAlign: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userName: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    marginRight: 8,
  },
  proPill: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  proPillText: {
    color: '#090d16',
    fontSize: 10,
    fontWeight: '800',
  },
  userEmail: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  userJoined: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 4,
  },
  vipBanner: {
    backgroundColor: 'rgba(251, 191, 36, 0.08)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.25)',
    padding: 14,
    marginBottom: 20,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vipTitle: {
    color: '#fbbf24',
    fontSize: 13,
    fontWeight: '800',
  },
  vipSub: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  activeBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  activeBadgeText: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '700',
  },
  sectionTitle: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
    marginLeft: 4,
  },
  menuGroup: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 18,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  menuIconBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  menuItemText: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  menuSubText: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  appVersionText: {
    color: Colors.textMuted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 20,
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
    marginBottom: 16,
  },
  modalTitle: {
    color: Colors.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  modalInputLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 10,
    marginBottom: 6,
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
    marginBottom: 6,
  },
  modalSubmitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 16,
  },
  modalSubmitText: {
    color: '#090d16',
    fontWeight: '800',
    fontSize: 15,
  },
});
