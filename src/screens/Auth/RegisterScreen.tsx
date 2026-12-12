import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';

export default function RegisterScreen({ navigation }: any) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = async () => {
    if (!fullName || !email || !password) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ thông tin');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Lỗi', 'Xác nhận mật khẩu không khớp');
      return;
    }

    setIsLoading(true);
    // API Call: POST /api/v1/auth/dang-ky
    setTimeout(() => {
      setIsLoading(false);
      Alert.alert('Thành công', 'Khởi tạo tài khoản FinAI thành công!', [
        { text: 'Bắt đầu', onPress: () => navigation.replace('MainTabs') },
      ]);
    }, 1000);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Tạo Tài Khoản FinAI</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.bannerBox}>
          <MaterialCommunityIcons name="gift-outline" size={24} color={Colors.primary} />
          <View style={{ marginLeft: 10, flex: 1 }}>
            <Text style={styles.bannerTitle}>Tặng gói FinAI PRO 30 ngày</Text>
            <Text style={styles.bannerSub}>Mở khóa AI Streaming & Nhập nhanh bằng giọng nói</Text>
          </View>
        </View>

        <Text style={styles.label}>HỌ VÀ TÊN</Text>
        <TextInput
          style={styles.input}
          placeholder="Nhập họ và tên đầy đủ"
          placeholderTextColor={Colors.textMuted}
          value={fullName}
          onChangeText={setFullName}
        />

        <Text style={styles.label}>EMAIL ĐĂNG KÝ</Text>
        <TextInput
          style={styles.input}
          placeholder="email@fintech.vn"
          placeholderTextColor={Colors.textMuted}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
        />

        <Text style={styles.label}>MẬT KHẨU</Text>
        <TextInput
          style={styles.input}
          placeholder="Tối thiểu 6 ký tự"
          placeholderTextColor={Colors.textMuted}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <Text style={styles.label}>XÁC NHẬN MẬT KHẨU</Text>
        <TextInput
          style={styles.input}
          placeholder="Nhập lại mật khẩu"
          placeholderTextColor={Colors.textMuted}
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />

        <TouchableOpacity style={styles.submitBtn} onPress={handleRegister} disabled={isLoading}>
          {isLoading ? (
            <ActivityIndicator color="#090d16" />
          ) : (
            <Text style={styles.submitBtnText}>Hoàn Tất Đăng Ký</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.loginLink} onPress={() => navigation.navigate('Login')}>
          <Text style={styles.loginLinkText}>
            Đã có tài khoản? <Text style={styles.loginHighlight}>Đăng nhập ngay</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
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
  },
  headerTitle: { color: Colors.textPrimary, fontSize: 16, fontWeight: '800' },
  content: { padding: 20 },
  bannerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.25)',
    marginBottom: 20,
  },
  bannerTitle: { color: Colors.primary, fontSize: 13, fontWeight: '700' },
  bannerSub: { color: Colors.textSecondary, fontSize: 11, marginTop: 2 },
  label: { color: Colors.textMuted, fontSize: 11, fontWeight: '700', marginBottom: 6, marginTop: 8 },
  input: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.textPrimary,
    fontSize: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 10,
  },
  submitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 20,
  },
  submitBtnText: { color: '#090d16', fontSize: 14, fontWeight: '800' },
  loginLink: { alignItems: 'center', marginTop: 20 },
  loginLinkText: { color: Colors.textMuted, fontSize: 12 },
  loginHighlight: { color: Colors.primary, fontWeight: '700' },
});
