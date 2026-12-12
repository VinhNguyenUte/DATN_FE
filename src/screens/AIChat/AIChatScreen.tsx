import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Modal,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { aiService, PhienHoiThoaiItem, TinNhanItem } from '../../services/aiService';
import { authService } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';
import { getAuthToken } from '../../services/api';

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  time: string;
  isStreaming?: boolean;
  statusText?: string;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome-msg',
  sender: 'ai',
  text: 'Chào bạn! Mình là FinAI Copilot — trợ lý tài chính cá nhân của bạn. Bạn có thể gõ tự do bất kỳ câu hỏi nào về thu chi, số dư ví, ngân sách, mục tiêu tiết kiệm hoặc cách sử dụng ứng dụng FinAI!',
  time: 'Vừa xong',
};

export default function AIChatScreen() {
  const { user, refreshUser } = useAuth();
  const isPro = user?.goi_dich_vu === 'TRAPHI' || user?.vai_tro === 'QUANTRIVIEN';
  const [upgrading, setUpgrading] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [inputText, setInputText] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessions, setSessions] = useState<PhienHoiThoaiItem[]>([]);
  const [sessionsModalVisible, setSessionsModalVisible] = useState(false);
  const [loadingSessions, setLoadingSessions] = useState(false);

  const [renamingSessionId, setRenamingSessionId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');

  const [isSending, setIsSending] = useState(false);
  const [aiStatus, setAiStatus] = useState<string>('');
  const flatListRef = useRef<FlatList>(null);

  const loadSessionMessages = useCallback(async (targetId: string) => {
    try {
      const chitiet = await aiService.layChiTietPhien(targetId);
      setSessionId(targetId);
      if (chitiet && chitiet.tin_nhans && chitiet.tin_nhans.length > 0) {
        const mapped: ChatMessage[] = chitiet.tin_nhans.map((tn: TinNhanItem) => ({
          id: tn.ma_hoi_thoai,
          sender: tn.nguoi_gui === 'NGUOIDUNG' ? 'user' : 'ai',
          text: tn.noi_dung,
          time: tn.ngay_tao
            ? new Date(tn.ngay_tao).toLocaleTimeString('vi-VN', {
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'Vừa xong',
        }));
        setMessages(mapped);
      } else {
        setMessages([WELCOME_MESSAGE]);
      }
    } catch (err: any) {
      console.log('Không thể tải chi tiết phiên chat AI:', err.message);
    }
  }, []);

  const refreshSessions = useCallback(async (autoLoadFirst = false) => {
    if (!getAuthToken()) return;
    setLoadingSessions(true);
    try {
      const phienRes = await aiService.layDanhSachPhien();
      const items = phienRes?.items || [];
      setSessions(items);
      if (autoLoadFirst && items.length > 0) {
        await loadSessionMessages(items[0].ma_phien);
      }
    } catch (err: any) {
      console.log('Không thể tải danh sách phiên chat AI:', err.message);
    } finally {
      setLoadingSessions(false);
    }
  }, [loadSessionMessages]);

  useEffect(() => {
    refreshSessions(true);
  }, [refreshSessions]);

  const handleNewSession = () => {
    if (isSending) return;
    setSessionId(null);
    setMessages([{ ...WELCOME_MESSAGE, id: `welcome-${Date.now()}` }]);
    setSessionsModalVisible(false);
  };

  const handleSelectSession = async (item: PhienHoiThoaiItem) => {
    if (isSending) return;
    setSessionsModalVisible(false);
    await loadSessionMessages(item.ma_phien);
  };

  const handleStartRename = (item: PhienHoiThoaiItem) => {
    setRenamingSessionId(item.ma_phien);
    setRenameText(item.tieu_de || '');
  };

  const handleSaveRename = async (ma_phien: string) => {
    const trimmed = renameText.trim();
    if (!trimmed) {
      setRenamingSessionId(null);
      return;
    }
    try {
      await aiService.doiTenPhien(ma_phien, trimmed);
      setSessions((prev) =>
        prev.map((s) => (s.ma_phien === ma_phien ? { ...s, tieu_de: trimmed } : s))
      );
    } catch (err: any) {
      Alert.alert('Lỗi đổi tên', err.message || 'Không thể đổi tên phiên hội thoại.');
    } finally {
      setRenamingSessionId(null);
    }
  };

  const handleDeleteSession = async (ma_phien: string) => {
    try {
      await aiService.xoaPhien(ma_phien);
      setSessions((prev) => prev.filter((s) => s.ma_phien !== ma_phien));
      if (sessionId === ma_phien) {
        setSessionId(null);
        setMessages([{ ...WELCOME_MESSAGE, id: `welcome-${Date.now()}` }]);
      }
    } catch (err: any) {
      Alert.alert('Lỗi xóa phiên', err.message || 'Không thể xóa phiên hội thoại.');
    }
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend ?? inputText).trim();
    if (!text || isSending) return;

    const userMsgId = `u-${Date.now()}`;
    const nowTime = new Date().toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMsg: ChatMessage = {
      id: userMsgId,
      sender: 'user',
      text,
      time: nowTime,
    };

    const aiMsgId = `ai-${Date.now()}`;
    const aiPlaceholder: ChatMessage = {
      id: aiMsgId,
      sender: 'ai',
      text: '',
      time: nowTime,
      isStreaming: true,
      statusText: 'Đang kết nối Trợ lý AI...',
    };

    const wasNewSession = !sessionId;
    setMessages((prev) => [...prev, userMsg, aiPlaceholder]);
    if (!textToSend) setInputText('');
    setIsSending(true);
    setAiStatus('Đang xử lý...');

    try {
      const response = await aiService.guiTinNhanChat(
        text,
        sessionId,
        (chunk) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === aiMsgId
                ? { ...m, text: chunk, isStreaming: true, statusText: undefined }
                : m
            )
          );
        },
        (status) => {
          setAiStatus(status);
          setMessages((prev) =>
            prev.map((m) => (m.id === aiMsgId ? { ...m, statusText: status } : m))
          );
        }
      );

      if (response.ma_phien) {
        setSessionId(response.ma_phien);
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiMsgId
            ? { ...m, text: response.text, isStreaming: false, statusText: undefined }
            : m
        )
      );

      if (wasNewSession) {
        refreshSessions(false);
      }
    } catch (err: any) {
      console.log('Lỗi gửi tin nhắn AI:', err.message);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiMsgId
            ? {
                ...m,
                text: `Không thể kết nối với Trợ lý AI: ${
                  err.message || 'Vui lòng kiểm tra server backend và API Key.'
                }`,
                isStreaming: false,
                statusText: undefined,
              }
            : m
        )
      );
    } finally {
      setIsSending(false);
      setAiStatus('');
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  };

  const handleUpgradePro = async () => {
    setUpgrading(true);
    try {
      await authService.nangCapPro();
      await refreshUser();
      Alert.alert('Nâng cấp thành công! 🎉', 'Tài khoản của bạn đã được kích hoạt gói FinAI PRO.');
    } catch (err: any) {
      Alert.alert('Không thể nâng cấp', err.message || 'Vui lòng liên hệ Quản trị viên để kích hoạt gói PRO.');
    } finally {
      setUpgrading(false);
    }
  };

  const activeSession = sessions.find((s) => s.ma_phien === sessionId);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.rowAlign}>
          <View style={styles.aiBadge}>
            <MaterialCommunityIcons name="brain" size={20} color="#090d16" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {activeSession?.tieu_de || 'FinAI Copilot'}
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {isSending
                ? aiStatus || 'Đang phân tích & trả lời...'
                : 'Thu chi cá nhân & Hỗ trợ ứng dụng FinAI'}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.headerActionBtn}
              onPress={() => {
                refreshSessions(false);
                setSessionsModalVisible(true);
              }}
              accessibilityLabel="Danh sách phiên hội thoại"
            >
              <Ionicons name="chatbubbles-outline" size={18} color={Colors.textPrimary} />
              {sessions.length > 0 && (
                <View style={styles.sessionCountBadge}>
                  <Text style={styles.sessionCountText}>
                    {sessions.length > 9 ? '9+' : sessions.length}
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.headerActionBtn}
              onPress={handleNewSession}
              disabled={isSending}
              accessibilityLabel="Cuộc trò chuyện mới"
            >
              <Ionicons name="create-outline" size={18} color={Colors.primary} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Paywall nếu tài khoản chưa phải PRO */}
      {!isPro ? (
        <View style={styles.paywallContainer}>
          <View style={styles.paywallCard}>
            <View style={styles.paywallIconCircle}>
              <Ionicons name="lock-closed" size={30} color="#090d16" />
            </View>
            <View style={styles.proTag}>
              <Ionicons name="sparkles" size={12} color={Colors.primary} />
              <Text style={styles.proTagText}>TÍNH NĂNG DÀNH RIÊNG CHO GÓI PRO</Text>
            </View>
            <Text style={styles.paywallTitle}>Nâng cấp lên FinAI PRO để sử dụng AI</Text>
            <Text style={styles.paywallDesc}>
              Tài khoản hiện tại của bạn đang ở gói <Text style={{ color: '#fff', fontWeight: '700' }}>FREE</Text>. Hãy nâng cấp lên gói <Text style={{ color: Colors.primary, fontWeight: '700' }}>PRO</Text> để mở khóa toàn bộ trợ lý trí tuệ nhân tạo:
            </Text>

            <View style={styles.paywallFeatures}>
              <View style={styles.featureRow}>
                <Ionicons name="checkmark-circle" size={18} color={Colors.primary} />
                <Text style={styles.featureText}>Trò chuyện trực tiếp với FinAI Copilot 24/7</Text>
              </View>
              <View style={styles.featureRow}>
                <Ionicons name="checkmark-circle" size={18} color={Colors.primary} />
                <Text style={styles.featureText}>Phân tích thu chi, cảnh báo ngân sách thông minh</Text>
              </View>
              <View style={styles.featureRow}>
                <Ionicons name="checkmark-circle" size={18} color={Colors.primary} />
                <Text style={styles.featureText}>Nhập nhanh giao dịch bằng câu tiếng Việt tự nhiên</Text>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.upgradeProBtn, upgrading && { opacity: 0.7 }]}
              onPress={handleUpgradePro}
              disabled={upgrading}
              activeOpacity={0.85}
            >
              {upgrading ? (
                <ActivityIndicator color="#090d16" />
              ) : (
                <>
                  <Ionicons name="rocket-outline" size={18} color="#090d16" />
                  <Text style={styles.upgradeProBtnText}>Nâng cấp lên PRO ngay</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <>
          {/* Messages List */}
          <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
        renderItem={({ item }) => (
          <View
            style={[
              styles.msgWrapper,
              item.sender === 'user' ? styles.msgRight : styles.msgLeft,
            ]}
          >
            <View
              style={[
                styles.bubble,
                item.sender === 'user' ? styles.userBubble : styles.aiBubble,
              ]}
            >
              {item.statusText && !item.text ? (
                <View style={styles.statusBox}>
                  <ActivityIndicator
                    size="small"
                    color={Colors.primary}
                    style={{ marginRight: 8 }}
                  />
                  <Text style={styles.statusText}>{item.statusText}</Text>
                </View>
              ) : (
                <Text
                  style={[
                    styles.msgText,
                    item.sender === 'user' ? styles.userText : styles.aiText,
                  ]}
                >
                  {item.text}
                </Text>
              )}
              <View style={styles.timeRow}>
                <Text
                  style={[
                    styles.msgTime,
                    item.sender === 'user' && { color: 'rgba(9, 13, 22, 0.65)' },
                  ]}
                >
                  {item.time}
                </Text>
                {item.isStreaming && (
                  <ActivityIndicator
                    size={10}
                    color={Colors.primary}
                    style={{ marginLeft: 6 }}
                  />
                )}
              </View>
            </View>
          </View>
        )}
      />

      {/* Quick Prompts */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, paddingVertical: 16, marginBottom: 10 }}
        contentContainerStyle={styles.promptBar}
      >
        <TouchableOpacity
          style={styles.promptChip}
          onPress={() =>
            handleSend('Tháng này tôi đã thu chi bao nhiêu và tiêu nhiều nhất vào đâu?')
          }
          disabled={isSending}
        >
          <Text style={styles.promptText}>📊 Thu chi tháng này?</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.promptChip}
          onPress={() => handleSend('Gợi ý cho tôi cách tiết kiệm hiệu quả dựa trên chi tiêu')}
          disabled={isSending}
        >
          <Text style={styles.promptText}>💡 Cách tiết kiệm?</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.promptChip}
          onPress={() =>
            handleSend('Hướng dẫn tôi cách dùng FinAI Quick-Log và đề xuất danh mục mới')
          }
          disabled={isSending}
        >
          <Text style={styles.promptText}>📱 Cách dùng FinAI?</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Input Box */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={80}
      >
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Nhập câu hỏi về thu chi hoặc vấn đề ứng dụng..."
            placeholderTextColor={Colors.textMuted}
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={1000}
            onSubmitEditing={() => {
              if (Platform.OS !== 'web') handleSend();
            }}
            editable={!isSending}
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              (!inputText.trim() || isSending) && styles.sendButtonDisabled,
            ]}
            onPress={() => handleSend()}
            disabled={!inputText.trim() || isSending}
          >
            {isSending ? (
              <ActivityIndicator size="small" color="#090d16" />
            ) : (
              <Ionicons name="arrow-up" size={20} color="#090d16" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
        </>
      )}

      {/* Modal Danh sách Phiên hội thoại AI */}
      <Modal
        visible={sessionsModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setSessionsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <View style={styles.rowAlign}>
                <Ionicons name="chatbubbles" size={20} color={Colors.primary} />
                <Text style={styles.modalTitle}>Phiên hội thoại AI ({sessions.length})</Text>
              </View>
              <TouchableOpacity onPress={() => setSessionsModalVisible(false)}>
                <Ionicons name="close" size={22} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.newSessionBtn} onPress={handleNewSession}>
              <Ionicons name="add-circle-outline" size={18} color="#090d16" />
              <Text style={styles.newSessionBtnText}>Tạo cuộc trò chuyện mới</Text>
            </TouchableOpacity>

            {loadingSessions ? (
              <ActivityIndicator color={Colors.primary} style={{ marginVertical: 20 }} />
            ) : sessions.length === 0 ? (
              <Text style={styles.emptySessionsText}>
                Chưa có phiên hội thoại nào được lưu trong cơ sở dữ liệu.
              </Text>
            ) : (
              <ScrollView style={{ maxHeight: 360 }}>
                {sessions.map((s) => {
                  const isActive = s.ma_phien === sessionId;
                  const isRenaming = renamingSessionId === s.ma_phien;
                  return (
                    <View
                      key={s.ma_phien}
                      style={[
                        styles.sessionRow,
                        isActive && styles.sessionRowActive,
                      ]}
                    >
                      {isRenaming ? (
                        <View style={styles.renameRow}>
                          <TextInput
                            style={styles.renameInput}
                            value={renameText}
                            onChangeText={setRenameText}
                            placeholder="Nhập tiêu đề mới..."
                            placeholderTextColor={Colors.textMuted}
                            autoFocus
                          />
                          <TouchableOpacity
                            style={styles.iconMiniBtn}
                            onPress={() => handleSaveRename(s.ma_phien)}
                          >
                            <Ionicons name="checkmark" size={18} color={Colors.primary} />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.iconMiniBtn}
                            onPress={() => setRenamingSessionId(null)}
                          >
                            <Ionicons name="close" size={18} color={Colors.textMuted} />
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <>
                          <TouchableOpacity
                            style={{ flex: 1 }}
                            onPress={() => handleSelectSession(s)}
                          >
                            <Text style={styles.sessionTitle} numberOfLines={1}>
                              {s.tieu_de || 'Cuộc trò chuyện FinAI'}
                            </Text>
                            <Text style={styles.sessionDate}>
                              {s.ngay_tao
                                ? new Date(s.ngay_tao).toLocaleString('vi-VN')
                                : ''}
                            </Text>
                          </TouchableOpacity>

                          <View style={styles.sessionActions}>
                            <TouchableOpacity
                              style={styles.iconMiniBtn}
                              onPress={() => handleStartRename(s)}
                            >
                              <Ionicons name="pencil-outline" size={16} color={Colors.textMuted} />
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.iconMiniBtn}
                              onPress={() => handleDeleteSession(s.ma_phien)}
                            >
                              <Ionicons name="trash-outline" size={16} color={Colors.accentRose} />
                            </TouchableOpacity>
                          </View>
                        </>
                      )}
                    </View>
                  );
                })}
              </ScrollView>
            )}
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  rowAlign: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  aiBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  headerTitle: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  headerSub: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 8,
  },
  headerActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceCard,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sessionCountBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  sessionCountText: {
    color: '#090d16',
    fontSize: 9,
    fontWeight: '800',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 20,
  },
  msgWrapper: {
    marginBottom: 14,
    flexDirection: 'row',
  },
  msgLeft: {
    justifyContent: 'flex-start',
  },
  msgRight: {
    justifyContent: 'flex-end',
  },
  bubble: {
    maxWidth: '82%',
    borderRadius: 18,
    paddingHorizontal: 15,
    paddingVertical: 11,
  },
  userBubble: {
    backgroundColor: Colors.primary,
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    backgroundColor: Colors.surfaceCard,
    borderWidth: 1,
    borderColor: Colors.border,
    borderBottomLeftRadius: 4,
  },
  msgText: {
    fontSize: 14,
    lineHeight: 21,
  },
  userText: {
    color: '#090d16',
    fontWeight: '600',
  },
  aiText: {
    color: Colors.textPrimary,
  },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  statusText: {
    color: Colors.primary,
    fontSize: 13,
    fontStyle: 'italic',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  msgTime: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  promptBar: {
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 10,
  },
  promptChip: {
    backgroundColor: Colors.surfaceCard,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  promptText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 94,
    backgroundColor: Colors.surfaceCard,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 10,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 110,
    backgroundColor: Colors.background,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: Colors.textPrimary,
    fontSize: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: Colors.surfaceCard,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    borderTopWidth: 1,
    borderColor: Colors.border,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },
  newSessionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 14,
  },
  newSessionBtnText: {
    color: '#090d16',
    fontSize: 14,
    fontWeight: '700',
  },
  emptySessionsText: {
    color: Colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 24,
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sessionRowActive: {
    borderColor: Colors.primary,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
  },
  sessionTitle: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  sessionDate: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  sessionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 8,
  },
  iconMiniBtn: {
    padding: 6,
  },
  renameRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  renameInput: {
    flex: 1,
    backgroundColor: Colors.surfaceCard,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    color: Colors.textPrimary,
    fontSize: 13,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  paywallContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingBottom: 96,
  },
  paywallCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    alignItems: 'center',
  },
  paywallIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  proTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 12,
  },
  proTagText: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  paywallTitle: {
    color: Colors.textPrimary,
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 10,
  },
  paywallDesc: {
    color: Colors.textMuted,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 18,
  },
  paywallFeatures: {
    width: '100%',
    gap: 10,
    backgroundColor: Colors.background,
    borderRadius: 16,
    padding: 14,
    marginBottom: 20,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  featureText: {
    color: Colors.textPrimary,
    fontSize: 13,
    flex: 1,
  },
  upgradeProBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 999,
  },
  upgradeProBtnText: {
    color: '#090d16',
    fontSize: 15,
    fontWeight: '800',
  },
});
