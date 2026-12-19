import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { XStack, YStack } from 'tamagui';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import { AppText, Button } from '@/shared/components';
import { useEcoSaveStore } from '@/stores/useEcoSaveStore';

const ROUTE_STEPS = [
  '1. Đi thẳng theo đường Xuân Thủy khoảng 350m hướng về cầu Sài Gòn.',
  '2. Rẽ phải vào đường Quốc Hương / Thảo Điền thêm 280m.',
  '3. Điểm nhận hàng nằm bên tay phải — tìm bảng xanh Quầy EcoSave.',
];

export default function OrderDirectionsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const orders = useEcoSaveStore((s) => s.orders);

  const order = useMemo(
    () => orders.find((o) => o.id === id) ?? orders[0],
    [id, orders]
  );

  const [travelMode, setTravelMode] = useState<'walk' | 'bike'>('walk');

  if (!order) return null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <YStack flex={1}>
        <XStack style={styles.topBar}>
          <Pressable
            onPress={() => router.back()}
            style={styles.iconBtn}
            accessibilityRole="button"
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>
          <YStack flex={1}>
            <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
              D21 • Dẫn đường đến điểm nhận
            </AppText>
            <AppText variant="caption" color="textMuted" numberOfLines={1}>
              {order.merchantName}
            </AppText>
          </YStack>
        </XStack>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 16) + 92 },
          ]}
        >
          {/* Android-safe Interactive Route Map Canvas */}
          <View style={styles.mapCanvas}>
            <View style={styles.roadH} />
            <View style={styles.roadV} />
            <View style={styles.routeLine} />

            <View style={styles.originBadge}>
              <Ionicons name="navigate" size={14} color={colors.white} />
              <AppText variant="caption" color="white" weight="700" numberOfLines={1}>
                Bạn
              </AppText>
            </View>

            <View style={styles.destBadge}>
              <Ionicons name="storefront" size={14} color={colors.white} />
              <AppText variant="caption" color="white" weight="700" numberOfLines={1}>
                Điểm nhận
              </AppText>
            </View>

            <View style={styles.etaBanner}>
              <Ionicons
                name={travelMode === 'walk' ? 'walk' : 'bicycle'}
                size={16}
                color={colors.primaryDark}
              />
              <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                {travelMode === 'walk'
                  ? `8 phút đi bộ • ${order.distanceLabel}`
                  : `3 phút xe máy • ${order.distanceLabel}`}
              </AppText>
            </View>
          </View>

          <XStack gap={8}>
            <Button
              label="Đi bộ (8 phút)"
              variant={travelMode === 'walk' ? 'primary' : 'outline'}
              onPress={() => setTravelMode('walk')}
              style={styles.flex1}
            />
            <Button
              label="Xe máy (3 phút)"
              variant={travelMode === 'bike' ? 'primary' : 'outline'}
              onPress={() => setTravelMode('bike')}
              style={styles.flex1}
            />
          </XStack>

          <View style={styles.card}>
            <AppText variant="subhead" color="text" weight="700">
              Lộ trình chi tiết
            </AppText>
            {ROUTE_STEPS.map((stepText) => (
              <XStack key={stepText} gap={8} style={styles.stepRow}>
                <Ionicons name="arrow-forward-circle" size={18} color={colors.primary} />
                <AppText variant="body" color="text" style={styles.stepText}>
                  {stepText}
                </AppText>
              </XStack>
            ))}
          </View>

          <View style={styles.card}>
            <AppText variant="body" color="text" weight="700">
              Địa chỉ & Khung giờ
            </AppText>
            <AppText variant="caption" color="textMuted">
              {order.pickupAddress}
            </AppText>
            <AppText variant="caption" color="primaryDark" weight="700">
              {`Khung giờ nhận: ${order.pickupSlot}`}
            </AppText>
          </View>
        </ScrollView>

        <View
          style={[
            styles.bottomBar,
            { paddingBottom: Math.max(insets.bottom, 12) + 4 },
          ]}
        >
          <Button
            label="Tôi đã tới điểm nhận • Mở QR (D20)"
            onPress={() => router.replace(`/orders/qr/${order.id}` as Href)}
            style={styles.flex1}
          />
        </View>
      </YStack>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: 'center',
    gap: 10,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex1: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    gap: 14,
  },
  mapCanvas: {
    height: 230,
    borderRadius: radius.lg,
    backgroundColor: '#e8f5ee',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    overflow: 'hidden',
    position: 'relative',
  },
  roadH: {
    position: 'absolute',
    top: '56%',
    left: 0,
    right: 0,
    height: 10,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  roadV: {
    position: 'absolute',
    left: '64%',
    top: 0,
    bottom: 0,
    width: 10,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  routeLine: {
    position: 'absolute',
    top: '28%',
    left: '22%',
    width: '46%',
    height: '32%',
    borderLeftWidth: 4,
    borderBottomWidth: 4,
    borderColor: colors.primary,
    borderBottomLeftRadius: 12,
  },
  originBadge: {
    position: 'absolute',
    top: '18%',
    left: '14%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.info,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  destBadge: {
    position: 'absolute',
    top: '50%',
    right: '14%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryDark,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  etaBanner: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    elevation: 2,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 10,
  },
  stepRow: {
    alignItems: 'flex-start',
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.md,
    paddingTop: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
  },
});
