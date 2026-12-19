import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { XStack, YStack } from 'tamagui';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import { useMyOrdersQuery } from '@/hooks/useEcoSaveQueries';
import { formatVnd } from '@/models/marketplace';
import {
  ORDER_STATUS_LABEL,
  type OrderStatus,
} from '@/models/ordersAndImpact';
import { AppText, Button } from '@/shared/components';
import { useEcoSaveStore } from '@/stores/useEcoSaveStore';

type OrderFilter = 'ALL' | OrderStatus;

const FILTERS: { key: OrderFilter; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'CONFIRMED', label: 'Sẵn sàng nhận' },
  { key: 'PENDING', label: 'Chờ duyệt' },
  { key: 'COMPLETED', label: 'Hoàn tất (D24)' },
  { key: 'CANCELLED', label: 'Đã hủy' },
];

const STATUS_STYLE: Record<OrderStatus, { bg: string; color: string }> = {
  PENDING: { bg: colors.warningSoft, color: '#b45309' },
  CONFIRMED: { bg: colors.primarySoft, color: colors.primaryDark },
  COMPLETED: { bg: colors.infoSoft, color: colors.info },
  CANCELLED: { bg: colors.errorSoft, color: colors.error },
};

export default function OrdersScreen() {
  const router = useRouter();
  useMyOrdersQuery();
  const orders = useEcoSaveStore((s) => s.orders);

  const [filter, setFilter] = useState<OrderFilter>('ALL');

  const filteredOrders = useMemo(
    () =>
      filter === 'ALL' ? orders : orders.filter((o) => o.status === filter),
    [filter, orders]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <YStack flex={1} p={16} gap={12}>
        <XStack style={styles.headerRow}>
          <YStack flex={1}>
            <AppText variant="h2" color="text" style={styles.pageTitle} numberOfLines={1}>
              Đơn hàng & Lịch sử
            </AppText>
            <AppText variant="caption" color="textMuted" numberOfLines={1}>
              Theo dõi giữ chỗ, mã QR & lịch sử giải cứu (D24)
            </AppText>
          </YStack>

          <Pressable
            onPress={() => router.push('/orders/scan-qr' as Href)}
            style={styles.scanBtn}
            accessibilityRole="button"
          >
            <Ionicons name="qr-code-outline" size={16} color={colors.white} />
            <AppText variant="caption" color="white" weight="700" numberOfLines={1}>
              Quét QR
            </AppText>
          </Pressable>
        </XStack>

        {/* Horizontal Filter Pills — Fixed Height */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.horizontalPills}
          contentContainerStyle={styles.horizontalPillsContent}
        >
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                style={[styles.pill, active && styles.pillActive]}
                accessibilityRole="button"
              >
                <AppText
                  variant="caption"
                  color={active ? 'white' : 'text'}
                  weight="700"
                  numberOfLines={1}
                >
                  {f.label}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.listContent}>
          {filteredOrders.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="receipt-outline" size={32} color={colors.textMuted} />
              <AppText variant="body" color="textMuted" align="center">
                Chưa có đơn hàng nào trong trạng thái này.
              </AppText>
              <Button
                label="Khám phá ưu đãi ngay"
                onPress={() => router.push('/(tabs)/explore' as Href)}
              />
            </View>
          ) : (
            filteredOrders.map((order) => {
              const st = STATUS_STYLE[order.status];
              return (
                <Pressable
                  key={order.id}
                  onPress={() => router.push(`/orders/${order.id}` as Href)}
                  style={styles.card}
                  accessibilityRole="button"
                >
                  <XStack style={styles.spaceBetween}>
                    <AppText variant="caption" color="textMuted" weight="700" numberOfLines={1}>
                      {`${order.orderCode} • ${order.createdAt}`}
                    </AppText>
                    <View style={[styles.badge, { backgroundColor: st.bg }]}>
                      <AppText
                        variant="caption"
                        color={st.color}
                        weight="700"
                        numberOfLines={1}
                      >
                        {ORDER_STATUS_LABEL[order.status]}
                      </AppText>
                    </View>
                  </XStack>

                  <AppText variant="subhead" color="text" weight="700" numberOfLines={2}>
                    {order.title}
                  </AppText>

                  <AppText variant="caption" color="textMuted" numberOfLines={1}>
                    {`${order.merchantName} • ${order.pickupSlot}`}
                  </AppText>

                  <XStack style={styles.spaceBetween}>
                    <AppText variant="body" color="primaryDark" weight="700" numberOfLines={1}>
                      {order.totalPrice === 0
                        ? 'Miễn phí 0đ'
                        : formatVnd(order.totalPrice)}
                    </AppText>
                    <XStack gap={4} style={styles.inlineCenter}>
                      <Ionicons name="leaf" size={14} color={colors.primary} />
                      <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                        {`-${order.co2SavedKg} kg CO₂e`}
                      </AppText>
                    </XStack>
                  </XStack>

                  <XStack gap={8}>
                    {order.status !== 'COMPLETED' && order.status !== 'CANCELLED' ? (
                      <Button
                        label="Mở mã QR (D20)"
                        onPress={() =>
                          router.push(`/orders/qr/${order.id}` as Href)
                        }
                        style={styles.flex1}
                      />
                    ) : null}
                    <Button
                      label={
                        order.status === 'COMPLETED' && !order.reviewed
                          ? 'Đánh giá 1–5 sao (D25)'
                          : 'Chi tiết đơn (D19)'
                      }
                      variant="outline"
                      onPress={() => router.push(`/orders/${order.id}` as Href)}
                      style={styles.flex1}
                    />
                  </XStack>
                </Pressable>
              );
            })
          )}
        </ScrollView>
      </YStack>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  pageTitle: {
    fontSize: 24,
    lineHeight: 30,
  },
  scanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: radius.md,
  },
  horizontalPills: {
    height: 40,
    flexGrow: 0,
  },
  horizontalPillsContent: {
    alignItems: 'center',
    gap: 8,
  },
  pill: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  pillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  listContent: {
    gap: 12,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 8,
  },
  spaceBetween: {
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  inlineCenter: {
    alignItems: 'center',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  flex1: {
    flex: 1,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: 'center',
    gap: 12,
  },
});
