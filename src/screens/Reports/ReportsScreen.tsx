import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { CategoryIcon } from '../../components/CategoryIcon';
import { dashboardService, TongQuanTaiChinh, ThongKeDanhMuc, NganSachTienDo } from '../../services/dashboardService';
import { getAuthToken } from '../../services/api';

const { width } = Dimensions.get('window');

interface CategoryExpenseItem {
  id: string;
  name: string;
  amount: number;
  percentage: number;
  color: string;
  icon: string;
  budget: number;
}

const CATEGORY_COLORS = ['#f59e0b', '#38bdf8', '#818cf8', '#ec4899', '#10b981', '#f43f5e'];

export default function ReportsScreen({ navigation }: any) {
  const [selectedPeriod, setSelectedPeriod] = useState<'month' | 'last_month' | 'year'>('month');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [totalIncome, setTotalIncome] = useState(0);
  const [totalExpense, setTotalExpense] = useState(0);
  const [savingsRate, setSavingsRate] = useState(0);
  const [categories, setCategories] = useState<CategoryExpenseItem[]>([]);
  const [budgetList, setBudgetList] = useState<NganSachTienDo[]>([]);

  const fetchDashboardData = useCallback(async () => {
    if (!getAuthToken()) return;
    try {
      const now = new Date();
      let queryMonth: string | undefined;

      if (selectedPeriod === 'month') {
        queryMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      } else if (selectedPeriod === 'last_month') {
        const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        queryMonth = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, '0')}`;
      }

      const res = await dashboardService.layTongQuan({ thang: queryMonth });
      if (res) {
        setTotalIncome(Number(res.tong_thu) || 0);
        setTotalExpense(Number(res.tong_chi) || 0);
        setSavingsRate(res.ti_le_tiet_kiem !== null ? Math.round(res.ti_le_tiet_kiem) : 0);
        setBudgetList(res.ngan_sach || []);

        const mappedCats: CategoryExpenseItem[] = (res.chi_theo_danh_muc || []).map((cat, idx) => {
          const budgetMatch = res.ngan_sach?.find((b) => b.ma_ngan_sach === cat.ma_danh_muc);
          return {
            id: cat.ma_danh_muc,
            name: cat.ten,
            amount: Number(cat.tong),
            percentage: Math.round(Number(cat.ti_le)),
            color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
            icon: cat.bieu_tuong || 'pricetag-outline',
            budget: budgetMatch ? Number(budgetMatch.so_tien_gioi_han) : Math.round(Number(cat.tong) * 1.3),
          };
        });
        setCategories(mappedCats);
      }
    } catch (err: any) {
      console.log('Lỗi tải báo cáo:', err.message);
    }
  }, [selectedPeriod]);

  useEffect(() => {
    setLoading(true);
    fetchDashboardData().finally(() => setLoading(false));
  }, [fetchDashboardData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
  };

  const savingsAmount = Math.max(0, totalIncome - totalExpense);
  const highestExpense = categories.length > 0 ? categories[0] : null;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Báo Cáo & Ngân Sách</Text>
          <Text style={styles.headerSub}>Phân tích chuyên sâu & Tối ưu dòng tiền</Text>
        </View>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => navigation.navigate('Trợ lý AI')}
        >
          <MaterialCommunityIcons name="brain" size={20} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {/* Period Selector Tabs */}
        <View style={styles.periodRow}>
          {[
            { key: 'month', label: 'Tháng này' },
            { key: 'last_month', label: 'Tháng trước' },
            { key: 'year', label: 'Cả năm' },
          ].map((period) => (
            <TouchableOpacity
              key={period.key}
              style={[
                styles.periodBtn,
                selectedPeriod === period.key && styles.periodBtnActive,
              ]}
              onPress={() => setSelectedPeriod(period.key as any)}
            >
              <Text
                style={[
                  styles.periodBtnText,
                  selectedPeriod === period.key && styles.periodBtnTextActive,
                ]}
              >
                {period.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <ActivityIndicator size="small" color={Colors.primary} style={{ marginVertical: 30 }} />
        ) : (
          <>
            {/* Savings & Financial Health Summary Card */}
            <View style={styles.summaryCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.summaryLabel}>TỶ LỆ TÍCH LŨY TIẾT KIỆM</Text>
                <View style={styles.healthBadge}>
                  <Ionicons name="shield-checkmark" size={13} color={Colors.primary} />
                  <Text style={styles.healthBadgeText}>
                    Sức khỏe: {savingsRate >= 30 ? 'Rất tốt' : savingsRate >= 15 ? 'Khá' : 'Cần chú ý'}
                  </Text>
                </View>
              </View>

              <View style={styles.rateDisplayRow}>
                <Text style={styles.rateValue}>{savingsRate}%</Text>
                <View style={styles.rateAmountBox}>
                  <Text style={styles.rateSubLabel}>Dư tích lũy ròng:</Text>
                  <Text style={styles.rateAmountValue}>
                    +{savingsAmount.toLocaleString('vi-VN')} đ
                  </Text>
                </View>
              </View>

              {/* Progress Bar */}
              <View style={styles.progressBarTrack}>
                <View
                  style={[
                    styles.progressBarFill,
                    { width: `${Math.min(100, Math.max(0, savingsRate))}%` },
                  ]}
                />
              </View>

              <View style={styles.summarySplit}>
                <View style={styles.summarySplitItem}>
                  <Text style={styles.splitMuted}>Tổng thu nhập:</Text>
                  <Text style={styles.splitIncome}>+{totalIncome.toLocaleString('vi-VN')} đ</Text>
                </View>
                <View style={styles.splitDivider} />
                <View style={styles.summarySplitItem}>
                  <Text style={styles.splitMuted}>Tổng chi tiêu:</Text>
                  <Text style={styles.splitExpense}>-{totalExpense.toLocaleString('vi-VN')} đ</Text>
                </View>
              </View>
            </View>

            {/* AI Insight Card */}
            <View style={styles.aiInsightCard}>
              <View style={styles.rowAlign}>
                <MaterialCommunityIcons name="robot" size={18} color={Colors.primary} />
                <Text style={styles.aiInsightTitle}>NHẬN XÉT CỦA FINAI COPILOT</Text>
              </View>
              <Text style={styles.aiInsightBody}>
                {highestExpense ? (
                  <>
                    Mức chi cho <Text style={styles.highlightText}>{highestExpense.name}</Text> chiếm{' '}
                    <Text style={styles.highlightRed}>{highestExpense.percentage}%</Text> tổng chi tiêu kỳ này.
                    {highestExpense.percentage > 35
                      ? ' Đây là khoản chi chiếm tỷ trọng lớn nhất, bạn nên rà soát để tối ưu ngân sách.'
                      : ' Phân bổ chi tiêu hiện tại tương đối cân bằng với mục tiêu tích lũy của bạn.'}
                  </>
                ) : (
                  'Chưa ghi nhận đủ dữ liệu giao dịch trong kỳ để đưa ra khuyến nghị chi tiết.'
                )}
              </Text>
            </View>

            {/* Expense Category Breakdown */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>CƠ CẤU CHI TIÊU THEO DANH MỤC</Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('ProposeCategory')}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  backgroundColor: 'rgba(16, 185, 129, 0.14)',
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 999,
                }}
              >
                <Ionicons name="add" size={14} color={Colors.primary} />
                <Text style={{ color: Colors.primary, fontSize: 11, fontWeight: '700' }}>
                  Đề xuất
                </Text>
              </TouchableOpacity>
            </View>

            {/* Multi-segment Color Bar */}
            <View style={styles.segmentBar}>
              {categories.map((c) => (
                <View
                  key={c.id}
                  style={{
                    width: `${Math.max(4, c.percentage)}%`,
                    height: 10,
                    backgroundColor: c.color,
                    borderRadius: 2,
                  }}
                />
              ))}
            </View>

            {/* Category List with Budget Bars */}
            {categories.map((cat) => {
              const usedRatio = cat.budget > 0 ? Math.min(100, Math.round((cat.amount / cat.budget) * 100)) : 0;
              const isWarning = usedRatio > 80;

              return (
                <View key={cat.id} style={styles.categoryCard}>
                  <View style={styles.catTopRow}>
                    <View style={styles.rowAlign}>
                      <View style={[styles.catIconBox, { backgroundColor: `${cat.color}20` }]}>
                        <CategoryIcon icon={cat.icon} size={20} color={cat.color} />
                      </View>
                      <View>
                        <Text style={styles.catName}>{cat.name}</Text>
                        <Text style={styles.catBudgetInfo}>
                          Hạn mức: {cat.budget.toLocaleString('vi-VN')} đ
                        </Text>
                      </View>
                    </View>

                    <View style={styles.catAmountCol}>
                      <Text style={styles.catAmount}>-{cat.amount.toLocaleString('vi-VN')} đ</Text>
                      <Text style={styles.catPercentage}>{cat.percentage}% chi tiêu</Text>
                    </View>
                  </View>

                  {/* Budget Progress Bar */}
                  <View style={styles.catProgressTrack}>
                    <View
                      style={[
                        styles.catProgressFill,
                        {
                          width: `${usedRatio}%`,
                          backgroundColor: isWarning ? Colors.accentRose : cat.color,
                        },
                      ]}
                    />
                  </View>

                  <View style={styles.rowBetween}>
                    <Text style={styles.catUsedText}>Đã dùng {usedRatio}% hạn mức</Text>
                    {isWarning && (
                      <View style={styles.warningBadge}>
                        <Text style={styles.warningText}>Gần chạm hạn mức</Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </>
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
  periodRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceCard,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  periodBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  periodBtnActive: {
    backgroundColor: Colors.primary,
  },
  periodBtnText: {
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  periodBtnTextActive: {
    color: '#090d16',
    fontWeight: '800',
  },
  summaryCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 14,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowAlign: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  healthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  healthBadgeText: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  rateDisplayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginVertical: 14,
  },
  rateValue: {
    color: Colors.primary,
    fontSize: 42,
    fontWeight: '900',
  },
  rateAmountBox: {
    alignItems: 'flex-end',
  },
  rateSubLabel: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  rateAmountValue: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 2,
  },
  progressBarTrack: {
    height: 8,
    backgroundColor: Colors.background,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 4,
  },
  summarySplit: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
    paddingTop: 12,
  },
  summarySplitItem: {
    flex: 1,
  },
  splitMuted: {
    color: Colors.textMuted,
    fontSize: 11,
    marginBottom: 2,
  },
  splitIncome: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  splitExpense: {
    color: Colors.accentRose,
    fontSize: 14,
    fontWeight: '800',
  },
  splitDivider: {
    width: 1,
    backgroundColor: Colors.border,
    marginHorizontal: 12,
  },
  aiInsightCard: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    padding: 14,
    marginBottom: 18,
  },
  aiInsightTitle: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '800',
    marginLeft: 6,
    letterSpacing: 1,
  },
  aiInsightBody: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 8,
  },
  highlightText: {
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  highlightRed: {
    color: Colors.accentRose,
    fontWeight: '700',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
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
  segmentBar: {
    flexDirection: 'row',
    gap: 3,
    marginBottom: 16,
  },
  categoryCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 10,
  },
  catTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  catIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  catName: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  catBudgetInfo: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  catAmountCol: {
    alignItems: 'flex-end',
  },
  catAmount: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  catPercentage: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  catProgressTrack: {
    height: 6,
    backgroundColor: Colors.background,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  catProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  catUsedText: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  warningBadge: {
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  warningText: {
    color: Colors.accentRose,
    fontSize: 10,
    fontWeight: '700',
  },
});
