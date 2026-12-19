import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { XStack, YStack } from 'tamagui';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import { AppText, Button } from '@/shared/components';
import { useEcoSaveStore } from '@/stores/useEcoSaveStore';

export default function QrPickupScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const orders = useEcoSaveStore((s) => s.orders);

  const order = useMemo(
    () => orders.find((o) => o.id === id) ?? orders[0],
    [id, orders]
  );

  const [refreshSec, setRefreshSec] = useState<number>(299);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setRefreshSec((prev) => (prev > 1 ? prev - 1 : 299));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  if (!order) return null;

  const mins = String(Math.floor(refreshSec / 60)).padStart(2, '0');
  const secs = String(refreshSec % 60).padStart(2, '0');

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <YStack flex={1} p={16} gap={14}>
        <XStack style={styles.topRow}>
          <Pressable
            onPress={() => router.back()}
            style={styles.iconBtn}
            accessibilityRole="button"
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>
          <AppText variant="subhead" color="text" weight="700" numberOfLines={1} style={styles.flex1}>
            D20 • Mã QR nhận thực phẩm
          </AppText>
          <View style={styles.brightPill}>
            <Ionicons name="sunny" size={14} color="#b45309" />
            <AppText variant="caption" color="#b45309" weight="700" numberOfLines={1}>
              Sáng tối ưu
            </AppText>
          </View>
        </XStack>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <View style={styles.qrCard}>
            <View style={styles.readyBadge}>
              <Ionicons name="checkmark-circle" size={15} color={colors.primaryDark} />
              <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                Sẵn sàng quét tại quầy
              </AppText>
            </View>

            <AppText variant="subhead" color="text" weight="700" align="center">
              Mã Nhận Thực Phẩm Cứu Trợ
            </AppText>
            <AppText variant="caption" color="textMuted" align="center">
              Xuất trình mã này cho nhân viên cửa hàng hoặc người tặng để đối soát hoàn tất.
            </AppText>

            <View style={styles.qrFrame}>
              <Ionicons name="qr-code-outline" size={172} color={colors.text} />
            </View>

            <XStack gap={8} style={styles.codeRow}>
              <AppText variant="subhead" color="primaryDark" weight="700">
                {order.qrCodeToken}
              </AppText>
              <Pressable
                onPress={() => setCopied(true)}
                style={styles.copyBtn}
                accessibilityRole="button"
              >
                <Ionicons name="copy-outline" size={14} color={colors.primaryDark} />
                <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                  {copied ? 'Đã sao chép' : 'Sao chép'}
                </AppText>
              </Pressable>
            </XStack>

            <XStack gap={6} style={styles.inlineCenter}>
              <Ionicons name="refresh-outline" size={14} color={colors.textMuted} />
              <AppText variant="caption" color="textMuted">
                {`Mã tự động làm mới sau ${mins}:${secs}`}
              </AppText>
            </XStack>
          </View>

          <View style={styles.infoCard}>
            <XStack gap={10} style={styles.inlineCenter}>
              <Ionicons name="storefront-outline" size={20} color={colors.primaryDark} />
              <YStack flex={1}>
                <AppText variant="body" color="text" weight="700">
                  {order.merchantName}
                </AppText>
                <AppText variant="caption" color="textMuted">
                  {order.pickupAddress}
                </AppText>
              </YStack>
            </XStack>

            <XStack gap={10} style={styles.inlineCenter}>
              <Ionicons name="time-outline" size={20} color={colors.primaryDark} />
              <YStack flex={1}>
                <AppText variant="body" color="primaryDark" weight="700">
                  {`Khung giờ vàng: ${order.pickupSlot}`}
                </AppText>
                <AppText variant="caption" color="textMuted">
                  {`${order.quantity}x ${order.title}`}
                </AppText>
              </YStack>
            </XStack>
          </View>

          <XStack gap={10}>
            <Button
              label="Chỉ đường (D21)"
              variant="outline"
              onPress={() =>
                router.push(`/orders/directions/${order.id}` as Href)
              }
              style={styles.flex1}
            />
            <Button
              label="Quét đối soát (D22)"
              onPress={() => router.push('/orders/scan-qr' as Href)}
              style={styles.flex1}
            />
          </XStack>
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
  topRow: {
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
  brightPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.warningSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  scrollContent: {
    gap: 14,
    paddingBottom: 28,
  },
  qrCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    alignItems: 'center',
    gap: 10,
  },
  readyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  qrFrame: {
    padding: 18,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
    marginVertical: 6,
  },
  codeRow: {
    alignItems: 'center',
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  inlineCenter: {
    alignItems: 'center',
  },
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 12,
  },
});
