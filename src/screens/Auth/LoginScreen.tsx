import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import * as AuthSession from 'expo-auth-session';
import { Colors } from '../../constants/colors';

WebBrowser.maybeCompleteAuthSession();

interface GoogleOAuthRunnerProps {
  clientId: string;
  triggerCount: number;
  onSuccess: (tokens: { id_token?: string; access_token?: string }) => Promise<void>;
  onError: (msg: string) => void;
}

const GoogleOAuthRunner: React.FC<GoogleOAuthRunnerProps> = ({
  clientId,
  triggerCount,
  onSuccess,
  onError,
}) => {
  const [request, response, promptAsync] = Google.useAuthRequest({
    clientId,
    webClientId: clientId,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || clientId,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || clientId,
    scopes: ['openid', 'profile', 'email'],
  });

  useEffect(() => {
    if (triggerCount > 0 && request) {
      promptAsync();
    }
  }, [triggerCount, request]);

  useEffect(() => {
    if (!response) return;
    if (response.type === 'success') {
      const idToken = response.params?.id_token;
      const accessToken = response.authentication?.accessToken;
      if (!idToken && !accessToken) {
        onError('Google không trả về token xác thực hợp lệ.');
        return;
      }
      onSuccess({ id_token: idToken, access_token: accessToken });
    } else if (response.type === 'error') {
      onError(
        response.error?.message ||
          'Google OAuth lỗi (401 invalid_client hoặc sai Redirect URI). Vui lòng kiểm tra lại Client ID trên Google Cloud Console.'
      );
    }
  }, [response]);

  return null;
};
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import {
  clearBiometricSession,
  getApiBaseUrl,
  getBiometricSession,
  setApiBaseUrl,
} from '../../services/api';

export default function LoginScreen({ navigation }: any) {
  const { login, register, loginWithGoogle, loginWithBiometric } = useAuth();
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  // Form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('user@finai.vn');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState<{ message: string; code?: string } | null>(null);

  // Quên mật khẩu Modal state
  const [forgotModalVisible, setForgotModalVisible] = useState(false);
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotOtpDemo, setForgotOtpDemo] = useState<string | null>(null);
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotLoading, setForgotLoading] = useState(false);

  // Google OAuth state (kết nối thật qua Google OAuth 2.0)
  const [googleModalVisible, setGoogleModalVisible] = useState(false);
  const [googleWebClientId, setGoogleWebClientId] = useState(() => {
    if (process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID) {
      return process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem('finai_google_client_id') || '';
    }
    return '';
  });
  const [activeGoogleClientId, setActiveGoogleClientId] = useState(() => {
    if (process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID) {
      return process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
    }
    if (process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID) {
      return process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
    }
    if (process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID) {
      return process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem('finai_google_client_id') || '';
    }
    return '';
  });
  const [googleTrigger, setGoogleTrigger] = useState(0);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  const redirectUri = AuthSession.makeRedirectUri({native: 'com.apollok99.finaimobile:/oauthredirect',});

  // Cấu hình kết nối máy chủ backend
  const [serverModalVisible, setServerModalVisible] = useState(false);
  const [currentServer, setCurrentServer] = useState(getApiBaseUrl());
  const [inputServer, setInputServer] = useState(getApiBaseUrl());
  const [isTestingServer, setIsTestingServer] = useState(false);

  const handleTestConnection = async (targetUrl: string) => {
    setIsTestingServer(true);
    let checkUrl = targetUrl.trim().replace(/\/+$/, '');
    if (!checkUrl.startsWith('http://') && !checkUrl.startsWith('https://')) {
      checkUrl = `http://${checkUrl}`;
    }
    const pingUrl = checkUrl.replace(/\/api\/v1$/, '') + '/docs';

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(pingUrl, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (res.ok || res.status < 500) {
        Alert.alert('Kết nối thành công! 🎉', `Máy chủ backend phản hồi tốt tại:\n${checkUrl}`);
      } else {
        Alert.alert('Máy chủ phản hồi lỗi', `Mã trạng thái HTTP: ${res.status}`);
      }
    } catch (err: any) {
      Alert.alert(
        'Không thể kết nối máy chủ ❌',
        `Không nhận được phản hồi từ:\n${pingUrl}\n\nNguyên nhân thường gặp:\n1. Điện thoại đang dùng 4G thay vì cùng mạng Wi-Fi.\n2. Wi-Fi quán cafe bật cô lập mạng (AP Isolation).\n3. Mẹo: Hãy bật Điểm phát sóng (Hotspot) trên điện thoại và kết nối máy tính vào mạng Hotspot đó.`
      );
    } finally {
      setIsTestingServer(false);
    }
  };

  const handleSaveServer = () => {
    if (!inputServer.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập địa chỉ máy chủ');
      return;
    }
    setApiBaseUrl(inputServer.trim());
    setCurrentServer(getApiBaseUrl());
    setServerModalVisible(false);
    Alert.alert('Đã cập nhật máy chủ', `Địa chỉ API mới:\n${getApiBaseUrl()}`);
  };

  // Xử lý Đăng nhập: POST /api/v1/auth/dang-nhap
  const handleLogin = async () => {
    setFormError(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      const msg = 'Vui lòng điền đầy đủ email và mật khẩu';
      setFormError({ message: msg });
      Alert.alert('Lỗi nhập liệu', msg);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      const msg = 'Định dạng email không hợp lệ';
      setFormError({ message: msg });
      Alert.alert('Lỗi nhập liệu', msg);
      return;
    }

    setIsLoading(true);
    try {
      await login(trimmedEmail, password, rememberMe);
    } catch (error: any) {
      const msg = error.message || 'Đăng nhập thất bại';
      const code = error.code;
      setFormError({ message: msg, code });
      Alert.alert('Đăng nhập thất bại', msg);
    } finally {
      setIsLoading(false);
    }
  };

  // Xử lý Đăng ký: POST /api/v1/auth/dang-ky
  const handleRegister = async () => {
    setFormError(null);
    const trimmedEmail = email.trim();
    if (!fullName.trim() || !trimmedEmail || !password) {
      const msg = 'Vui lòng nhập họ và tên, email và mật khẩu';
      setFormError({ message: msg });
      Alert.alert('Lỗi nhập liệu', msg);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      const msg = 'Định dạng email không hợp lệ';
      setFormError({ message: msg });
      Alert.alert('Lỗi nhập liệu', msg);
      return;
    }
    if (password.length < 8 || !(/[A-Za-z]/.test(password) && /\d/.test(password))) {
      const msg = 'Mật khẩu phải có tối thiểu 8 ký tự và chứa cả chữ lẫn số';
      setFormError({ message: msg });
      Alert.alert('Mật khẩu yếu', msg);
      return;
    }
    if (password !== confirmPassword) {
      const msg = 'Mật khẩu xác nhận không khớp';
      setFormError({ message: msg });
      Alert.alert('Xác nhận mật khẩu', msg);
      return;
    }

    setIsLoading(true);
    try {
      await register(fullName.trim(), trimmedEmail, password);
      Alert.alert(
        'Đăng ký thành công! 🎉',
        'Tài khoản FinAI của bạn đã được khởi tạo sẵn bộ danh mục thu chi tiêu chuẩn.'
      );
    } catch (error: any) {
      const msg = error.message || 'Không thể đăng ký tài khoản';
      setFormError({ message: msg, code: error.code });
      Alert.alert('Đăng ký thất bại', msg);
    } finally {
      setIsLoading(false);
    }
  };

  // // Xử lý đăng nhập Sinh trắc học (FaceID / Fingerprint)
  // const handleBiometricAuth = async () => {
  //   setFormError(null);
  //   if (Platform.OS === 'web') {
  //     Alert.alert(
  //       'Không hỗ trợ trên Web',
  //       'Đăng nhập bằng sinh trắc học (Vân tay / FaceID) chỉ khả dụng trên ứng dụng điện thoại.'
  //     );
  //     return;
  //   }

  //   try {
  //     const hasHardware = await LocalAuthentication.hasHardwareAsync();
  //     if (!hasHardware) {
  //       Alert.alert('Không hỗ trợ', 'Thiết bị này không có cảm biến vân tay hoặc FaceID.');
  //       return;
  //     }

  //     const isEnrolled = await LocalAuthentication.isEnrolledAsync();
  //     if (!isEnrolled) {
  //       Alert.alert(
  //         'Chưa thiết lập sinh trắc học',
  //         'Vui lòng cài đặt vân tay hoặc khuôn mặt trong phần Cài đặt của điện thoại trước.'
  //       );
  //       return;
  //     }

  //     const savedSession = await getBiometricSession();
  //     if (!savedSession) {
  //       Alert.alert(
  //         'Chưa kích hoạt sinh trắc học',
  //         'Vui lòng đăng nhập bằng Email và Mật khẩu (bật "Ghi nhớ phiên") ít nhất 1 lần để liên kết sinh trắc học.'
  //       );
  //       return;
  //     }

  //     const result = await LocalAuthentication.authenticateAsync({
  //       promptMessage: `Xác thực sinh trắc học cho ${savedSession.email}`,
  //       cancelLabel: 'Hủy',
  //       fallbackLabel: 'Dùng mật khẩu',
  //       disableDeviceFallback: false,
  //     });

  //     if (!result.success) {
  //       if (result.error !== 'user_cancel') {
  //         Alert.alert('Xác thực thất bại', 'Không thể nhận diện sinh trắc học. Vui lòng thử lại.');
  //       }
  //       return;
  //     }

  //     setIsLoading(true);
  //     try {
  //       await loginWithBiometric(savedSession.refreshToken);
  //     } catch (err: any) {
  //       await clearBiometricSession();
  //       const msg = err.message || 'Phiên đăng nhập sinh trắc học đã hết hạn. Vui lòng đăng nhập lại bằng mật khẩu.';
  //       setFormError({ message: msg });
  //       Alert.alert('Phiên hết hạn', msg);
  //     } finally {
  //       setIsLoading(false);
  //     }
  //   } catch (err: any) {
  //     Alert.alert('Lỗi sinh trắc học', err.message || 'Không thể khởi động cảm biến sinh trắc học.');
  //   }
  // };

  // Mở modal Quên mật khẩu
  const openForgotModal = () => {
    setForgotEmail(email.trim());
    setForgotStep(1);
    setForgotOtp('');
    setForgotOtpDemo(null);
    setForgotNewPassword('');
    setForgotConfirmPassword('');
    setForgotError(null);
    setForgotModalVisible(true);
  };

  const handleRequestOtp = async () => {
    setForgotError(null);
    const targetEmail = forgotEmail.trim();
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setForgotError('Vui lòng nhập địa chỉ email hợp lệ');
      return;
    }

    setForgotLoading(true);
    try {
      const res = await authService.quenMatKhau(targetEmail);
      setForgotOtpDemo(res.otp_demo || null);
      setForgotStep(2);
    } catch (err: any) {
      setForgotError(err.message || 'Không thể gửi mã OTP');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setForgotError(null);
    if (forgotOtp.trim().length !== 6) {
      setForgotError('Vui lòng nhập đủ 6 chữ số mã OTP');
      return;
    }
    if (
      forgotNewPassword.length < 8 ||
      !(/[A-Za-z]/.test(forgotNewPassword) && /\d/.test(forgotNewPassword))
    ) {
      setForgotError('Mật khẩu mới phải từ 8 ký tự, gồm cả chữ và số');
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setForgotError('Mật khẩu xác nhận không khớp');
      return;
    }

    setForgotLoading(true);
    try {
      const res = await authService.datLaiMatKhau(
        forgotEmail.trim(),
        forgotOtp.trim(),
        forgotNewPassword
      );
      setForgotModalVisible(false);
      setEmail(forgotEmail.trim());
      setPassword('');
      setFormError(null);
      Alert.alert('Thành công 🎉', res.thong_bao);
    } catch (err: any) {
      setForgotError(err.message || 'Đặt lại mật khẩu thất bại');
    } finally {
      setForgotLoading(false);
    }
  };

  // Đăng nhập bằng Google OAuth thật
  const handlePressGoogle = () => {
    setFormError(null);
    setGoogleError(null);
    if (!activeGoogleClientId.trim()) {
      setGoogleModalVisible(true);
      return;
    }
    setGoogleTrigger((c) => c + 1);
  };

  const handleSaveAndConnectGoogle = () => {
    setGoogleError(null);
    const trimmed = googleWebClientId.trim();
    if (!trimmed || !trimmed.includes('.apps.googleusercontent.com')) {
      setGoogleError('Client ID phải có dạng ...apps.googleusercontent.com');
      return;
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem('finai_google_client_id', trimmed);
    }
    setActiveGoogleClientId(trimmed);
    setGoogleModalVisible(false);
    setGoogleTrigger((c) => c + 1);
  };

  const handleGoogleTokenSuccess = async (tokens: { id_token?: string; access_token?: string }) => {
    setGoogleLoading(true);
    setFormError(null);
    try {
      await loginWithGoogle(tokens);
      setGoogleModalVisible(false);
    } catch (err: any) {
      const msg = err.message || 'Xác thực email Google thất bại.';
      setFormError({ message: msg, code: err.code });
      Alert.alert('Đăng nhập Google thất bại', msg);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleGoogleOAuthError = (msg: string) => {
    setFormError({ message: msg });
    Alert.alert('Lỗi Google OAuth', msg);
  };

  return (
    <SafeAreaView style={styles.container}>
      {Boolean(activeGoogleClientId) && (
        <GoogleOAuthRunner
          key={activeGoogleClientId}
          clientId={activeGoogleClientId}
          triggerCount={googleTrigger}
          onSuccess={handleGoogleTokenSuccess}
          onError={handleGoogleOAuthError}
        />
      )}
      <StatusBar barStyle="light-content" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Logo & Brand Header */}
          <View style={styles.headerArea}>
            <View style={styles.logoContainer}>
              <View style={styles.logoGlow} />
              <View style={styles.logoIcon}>
                <MaterialCommunityIcons name="brain" size={32} color="#090d16" />
              </View>
            </View>

            <View style={styles.brandRow}>
              <Text style={styles.brandText}>FinAI</Text>
              <View style={styles.proPill}>
                <Text style={styles.proPillText}>AI COPILOT</Text>
              </View>
            </View>

            <Text style={styles.taglineText}>
              Quản lý tài chính cá nhân thông minh & Trợ lý dòng tiền AI
            </Text>
          </View>

          {/* Mode Switcher Tabs */}
          <View style={styles.tabSwitchContainer}>
            <TouchableOpacity
              style={[
                styles.tabBtn,
                authMode === 'login' && styles.tabBtnActive,
              ]}
              onPress={() => {
                setAuthMode('login');
                setFormError(null);
              }}
            >
              <Text
                style={[
                  styles.tabBtnText,
                  authMode === 'login' && styles.tabBtnTextActive,
                ]}
              >
                Đăng nhập
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tabBtn,
                authMode === 'register' && styles.tabBtnActive,
              ]}
              onPress={() => {
                setAuthMode('register');
                setFormError(null);
              }}
            >
              <Text
                style={[
                  styles.tabBtnText,
                  authMode === 'register' && styles.tabBtnTextActive,
                ]}
              >
                Đăng ký tài khoản
              </Text>
            </TouchableOpacity>
          </View>

          {/* Form Card */}
          <View style={styles.formCard}>
            {authMode === 'register' && (
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>HỌ VÀ TÊN</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons
                    name="person-outline"
                    size={18}
                    color={Colors.textMuted}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.textInput}
                    placeholder="Nguyễn Nhật Minh"
                    placeholderTextColor={Colors.textMuted}
                    value={fullName}
                    onChangeText={setFullName}
                    autoCapitalize="words"
                  />
                </View>
              </View>
            )}

            {/* Email Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>ĐỊA CHỈ EMAIL</Text>
              <View style={styles.inputWrapper}>
                <Ionicons
                  name="mail-outline"
                  size={18}
                  color={Colors.textMuted}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.textInput}
                  placeholder="name@example.com"
                  placeholderTextColor={Colors.textMuted}
                  value={email}
                  onChangeText={(v) => {
                    setEmail(v);
                    if (formError) setFormError(null);
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>

            {/* Password Input */}
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.inputLabel}>MẬT KHẨU</Text>
                {authMode === 'login' && (
                  <TouchableOpacity onPress={openForgotModal}>
                    <Text style={styles.forgotPassText}>Quên mật khẩu?</Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.inputWrapper}>
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color={Colors.textMuted}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.textInput}
                  placeholder={authMode === 'register' ? 'Tối thiểu 8 ký tự (chữ + số)' : 'Nhập mật khẩu'}
                  placeholderTextColor={Colors.textMuted}
                  value={password}
                  onChangeText={(v) => {
                    setPassword(v);
                    if (formError) setFormError(null);
                  }}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity
                  style={styles.eyeBtn}
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={Colors.textMuted}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Confirm Password (Register mode) */}
            {authMode === 'register' && (
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>XÁC NHẬN MẬT KHẨU</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={18}
                    color={Colors.textMuted}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.textInput}
                    placeholder="Nhập lại mật khẩu"
                    placeholderTextColor={Colors.textMuted}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry={!showPassword}
                  />
                </View>
              </View>
            )}

            {/* Remember Me Option for Login */}
            {authMode === 'login' && (
              <TouchableOpacity
                style={styles.rememberRow}
                onPress={() => setRememberMe(!rememberMe)}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.checkbox,
                    rememberMe && styles.checkboxChecked,
                  ]}
                >
                  {rememberMe && (
                    <Ionicons name="checkmark" size={14} color="#090d16" />
                  )}
                </View>
                <Text style={styles.rememberText}>
                  Ghi nhớ phiên đăng nhập trên thiết bị này
                </Text>
              </TouchableOpacity>
            )}

            {/* Inline Error Banner */}
            {formError && (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={18} color="#f87171" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.errorBannerText}>{formError.message}</Text>
                  {formError.code === 'TAI_KHOAN_KHONG_TON_TAI' && authMode === 'login' && (
                    <TouchableOpacity
                      onPress={() => {
                        setAuthMode('register');
                        setFormError(null);
                      }}
                    >
                      <Text style={styles.errorActionLink}>
                        Chưa có tài khoản? Đăng ký ngay →
                      </Text>
                    </TouchableOpacity>
                  )}
                  {formError.code === 'SAI_MAT_KHAU' && authMode === 'login' && (
                    <TouchableOpacity onPress={openForgotModal}>
                      <Text style={styles.errorActionLink}>
                        Quên mật khẩu? Đặt lại ngay →
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}

            {/* Main Action Button */}
            <TouchableOpacity
              style={styles.submitBtn}
              onPress={authMode === 'login' ? handleLogin : handleRegister}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              {isLoading ? (
                <ActivityIndicator color="#090d16" />
              ) : (
                <View style={styles.btnRow}>
                  <Text style={styles.submitBtnText}>
                    {authMode === 'login'
                      ? 'Đăng Nhập FinAI'
                      : 'Đăng Ký & Tạo Dữ Liệu Mẫu'}
                  </Text>
                  <Ionicons
                    name="arrow-forward"
                    size={18}
                    color="#090d16"
                    style={{ marginLeft: 6 }}
                  />
                </View>
              )}
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>HOẶC TIẾP TỤC VỚI</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Quick Auth Options */}
            <View style={styles.socialAuthRow}>
              {/* <TouchableOpacity
                style={styles.socialBtn}
                onPress={handleBiometricAuth}
              >
                <Ionicons
                  name="finger-print-outline"
                  size={20}
                  color={Colors.primary}
                />
                <Text style={styles.socialBtnText}>Sinh trắc học</Text>
              </TouchableOpacity> */}

              <TouchableOpacity
                style={styles.socialBtn}
                onPress={handlePressGoogle}
                disabled={googleLoading}
              >
                {googleLoading ? (
                  <ActivityIndicator size="small" color={Colors.secondary} />
                ) : (
                  <Ionicons name="logo-google" size={18} color={Colors.secondary} />
                )}
                <Text style={styles.socialBtnText}>Google</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Security Note Footer */}
          <View style={styles.footerNote}>
            <Ionicons
              name="shield-checkmark"
              size={13}
              color={Colors.primary}
            />
            <Text style={styles.footerNoteText}>
              Bảo mật mã hóa đầu cuối AES-256 • Tiêu chuẩn Fintech ISO 27001
            </Text>
          </View>

          {/* Server Config Pill */}
          <TouchableOpacity
            style={styles.serverPill}
            onPress={() => {
              setInputServer(currentServer);
              setServerModalVisible(true);
            }}
          >
            <View style={styles.serverPillDot} />
            <Text style={styles.serverPillText} numberOfLines={1}>
              API: {currentServer}
            </Text>
            <Ionicons name="options-outline" size={14} color={Colors.primary} />
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Modal Cấu hình máy chủ */}
      <Modal
        visible={serverModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setServerModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleRow}>
                <Ionicons name="server" size={20} color={Colors.primary} />
                <Text style={styles.modalTitle}>Cấu hình kết nối Backend</Text>
              </View>
              <TouchableOpacity onPress={() => setServerModalVisible(false)}>
                <Ionicons name="close" size={22} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalDesc}>
              Nhập địa chỉ IP máy tính đang chạy server FastAPI (cùng mạng Wi-Fi hoặc Hotspot):
            </Text>

            <TextInput
              style={styles.modalInput}
              value={inputServer}
              onChangeText={setInputServer}
              placeholder="http://10.0.1.149:8000/api/v1"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
            />

            <View style={styles.modalQuickActions}>
              <TouchableOpacity
                style={[styles.quickTag, { borderColor: Colors.primary }]}
                onPress={() =>
                  setInputServer('https://dodge-hayes-encourages-risks.trycloudflare.com/api/v1')
                }
              >
                <Text style={[styles.quickTagText, { color: Colors.primary }]}>
                  Cloudflare Tunnel (Khuyên dùng)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickTag}
                onPress={() => setInputServer('http://10.0.1.149:8000/api/v1')}
              >
                <Text style={styles.quickTagText}>Wi-Fi (10.0.1.149)</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.testBtn]}
                onPress={() => handleTestConnection(inputServer)}
                disabled={isTestingServer}
              >
                {isTestingServer ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons name="pulse" size={16} color="#fff" style={{ marginRight: 6 }} />
                    <Text style={styles.modalBtnText}>Kiểm tra Ping</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalBtn, styles.saveBtn]}
                onPress={handleSaveServer}
              >
                <Ionicons name="checkmark" size={16} color="#062b1e" style={{ marginRight: 6 }} />
                <Text style={[styles.modalBtnText, { color: '#062b1e', fontWeight: 'bold' }]}>
                  Lưu & Áp dụng
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Quên mật khẩu (OTP 2 bước) */}
      <Modal
        visible={forgotModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setForgotModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleRow}>
                <Ionicons name="key-outline" size={20} color={Colors.primary} />
                <Text style={styles.modalTitle}>
                  {forgotStep === 1 ? 'Quên mật khẩu' : 'Đặt lại mật khẩu mới'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setForgotModalVisible(false)}>
                <Ionicons name="close" size={22} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            {forgotStep === 1 ? (
              <>
                <Text style={styles.modalDesc}>
                  Nhập email đã đăng ký tài khoản FinAI. Hệ thống sẽ gửi mã OTP 6 số để khôi phục mật khẩu.
                </Text>
                <TextInput
                  style={styles.modalInput}
                  value={forgotEmail}
                  onChangeText={(v) => {
                    setForgotEmail(v);
                    setForgotError(null);
                  }}
                  placeholder="name@example.com"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </>
            ) : (
              <>
                <Text style={styles.modalDesc}>
                  Nhập mã OTP 6 số đã gửi về {forgotEmail} và mật khẩu mới.
                </Text>
                {forgotOtpDemo && (
                  <TouchableOpacity
                    style={styles.otpDemoBox}
                    onPress={() => setForgotOtp(forgotOtpDemo)}
                  >
                    <Ionicons name="mail-unread-outline" size={16} color={Colors.primary} />
                    <Text style={styles.otpDemoText}>
                      Mã OTP của bạn: <Text style={{ fontWeight: '800' }}>{forgotOtpDemo}</Text> (Chạm để điền)
                    </Text>
                  </TouchableOpacity>
                )}
                <TextInput
                  style={styles.modalInput}
                  value={forgotOtp}
                  onChangeText={(v) => {
                    setForgotOtp(v);
                    setForgotError(null);
                  }}
                  placeholder="Mã OTP (6 chữ số)"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="number-pad"
                  maxLength={6}
                />
                <TextInput
                  style={styles.modalInput}
                  value={forgotNewPassword}
                  onChangeText={(v) => {
                    setForgotNewPassword(v);
                    setForgotError(null);
                  }}
                  placeholder="Mật khẩu mới (>= 8 ký tự, chữ + số)"
                  placeholderTextColor={Colors.textMuted}
                  secureTextEntry
                />
                <TextInput
                  style={styles.modalInput}
                  value={forgotConfirmPassword}
                  onChangeText={(v) => {
                    setForgotConfirmPassword(v);
                    setForgotError(null);
                  }}
                  placeholder="Xác nhận mật khẩu mới"
                  placeholderTextColor={Colors.textMuted}
                  secureTextEntry
                />
              </>
            )}

            {forgotError && (
              <View style={styles.modalErrorBox}>
                <Ionicons name="alert-circle" size={16} color="#f87171" />
                <Text style={styles.modalErrorText}>{forgotError}</Text>
              </View>
            )}

            <View style={styles.modalBtnRow}>
              {forgotStep === 2 && (
                <TouchableOpacity
                  style={[styles.modalBtn, styles.testBtn]}
                  onPress={() => {
                    setForgotStep(1);
                    setForgotError(null);
                  }}
                  disabled={forgotLoading}
                >
                  <Text style={styles.modalBtnText}>Quay lại</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.modalBtn, styles.saveBtn]}
                onPress={forgotStep === 1 ? handleRequestOtp : handleResetPassword}
                disabled={forgotLoading}
              >
                {forgotLoading ? (
                  <ActivityIndicator size="small" color="#062b1e" />
                ) : (
                  <Text style={[styles.modalBtnText, { color: '#062b1e', fontWeight: 'bold' }]}>
                    {forgotStep === 1 ? 'Gửi mã OTP' : 'Xác nhận đổi mật khẩu'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Cấu hình Google OAuth Client ID */}
      <Modal
        visible={googleModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setGoogleModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleRow}>
                <Ionicons name="logo-google" size={20} color={Colors.secondary} />
                <Text style={styles.modalTitle}>Kết nối Google OAuth</Text>
              </View>
              <TouchableOpacity onPress={() => setGoogleModalVisible(false)}>
                <Ionicons name="close" size={22} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalDesc}>
              Để đăng nhập & xác thực email thật qua Google, vui lòng dán Google OAuth Web Client ID (lấy từ Google Cloud Console):
            </Text>

            <Text style={{ color: Colors.textMuted, fontSize: 11, marginBottom: 8 }}>
              Redirect URI cần thêm trên Google Console:{'\n'}
              <Text style={{ color: Colors.primary, fontWeight: '600' }} selectable>
                {redirectUri}
              </Text>
            </Text>

            <TextInput
              style={styles.modalInput}
              value={googleWebClientId}
              onChangeText={(v) => {
                setGoogleWebClientId(v);
                setGoogleError(null);
              }}
              placeholder="xxxxxxxxxx.apps.googleusercontent.com"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
            />

            {googleError && (
              <View style={styles.modalErrorBox}>
                <Ionicons name="alert-circle" size={16} color="#f87171" />
                <Text style={styles.modalErrorText}>{googleError}</Text>
              </View>
            )}

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.testBtn]}
                onPress={() => setGoogleModalVisible(false)}
              >
                <Text style={styles.modalBtnText}>Đóng</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.saveBtn]}
                onPress={handleSaveAndConnectGoogle}
              >
                <Text style={[styles.modalBtnText, { color: '#062b1e', fontWeight: 'bold' }]}>
                  Mở Google Đăng nhập
                </Text>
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
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 40,
    justifyContent: 'center',
  },
  headerArea: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoContainer: {
    width: 68,
    height: 68,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  logoGlow: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(16, 185, 129, 0.25)',
  },
  logoIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandText: {
    color: Colors.textPrimary,
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  proPill: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  proPillText: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '800',
  },
  taglineText: {
    color: Colors.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: '85%',
  },
  tabSwitchContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceCard,
    borderRadius: 14,
    padding: 4,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  tabBtnActive: {
    backgroundColor: Colors.primary,
  },
  tabBtnText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  tabBtnTextActive: {
    color: '#090d16',
    fontWeight: '800',
  },
  formCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 6,
  },
  inputGroup: {
    marginBottom: 16,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inputLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  forgotPassText: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 14,
    paddingVertical: 12,
  },
  eyeBtn: {
    padding: 6,
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 2,
    gap: 8,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  rememberText: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  submitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  submitBtnText: {
    color: '#090d16',
    fontSize: 15,
    fontWeight: '800',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 18,
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.borderLight,
  },
  dividerText: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  socialAuthRow: {
    flexDirection: 'row',
    gap: 10,
  },
  socialBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceCardElevated,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  socialBtnText: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
    gap: 6,
  },
  footerNoteText: {
    color: Colors.textMuted,
    fontSize: 10,
    textAlign: 'center',
  },
  serverPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 14,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: 'rgba(30, 41, 59, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    gap: 6,
  },
  serverPillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  serverPillText: {
    color: Colors.textMuted,
    fontSize: 11,
    maxWidth: 240,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  modalDesc: {
    color: Colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 12,
  },
  modalInput: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#fff',
    fontSize: 13,
    marginBottom: 10,
  },
  modalQuickActions: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  quickTag: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  quickTagText: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  modalBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 10,
  },
  testBtn: {
    backgroundColor: '#334155',
  },
  saveBtn: {
    backgroundColor: Colors.primary,
  },
  modalBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.4)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  errorBannerText: {
    color: '#fca5a5',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  errorActionLink: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  modalErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 12,
  },
  modalErrorText: {
    color: '#fca5a5',
    fontSize: 12,
    flex: 1,
  },
  otpDemoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  otpDemoText: {
    color: Colors.primary,
    fontSize: 12,
    flex: 1,
  },
  googleAccountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  googleAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  googleAvatarText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  googleAccountName: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  googleAccountEmail: {
    color: Colors.textMuted,
    fontSize: 12,
  },
});
