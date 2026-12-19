import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { XStack, YStack } from 'tamagui';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import type { RescueOrder } from '@/models/ordersAndImpact';
import { AppText, Button, Input } from '@/shared/components';
import { useEcoSaveStore } from '@/stores/useEcoSaveStore';

export default function ScanQrOrderScreen() {
  const router = useRouter();
  const orders = useEcoSaveStore((s) => s.orders);
  const verifyQrOrder = useEcoSaveStore((s) => s.verifyQrOrder);

  const [flashOn, setFlashOn] = useState<boolean>(false);
  const [tokenInput, setTokenInput] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [verifiedOrder, setVerifiedOrder] = useState<RescueOrder | null>(null);
  const [verifying, setVerifying] = useState<boolean>(false);

  const pendingOrders = useMemo(
    () =>
      orders.filter((o) => o.status === 'CONFIRMED' || o.status === 'PENDING'),
    [orders]
  );

  const handleVerify = async (tokenToUse?: string) => {
    const code = (tokenToUse ?? tokenInput).trim();
    if (!code) {
      setErrorMsg('Vui lòng nhập hoặc chọn mã QR cần đối soát.');
      return;
    }
    setErrorMsg('');
    setVerifying(true);
    const result = await verifyQrOrder(code);
    setVerifying(false);

    if (!result) {
      setErrorMsg(`Không tìm thấy đơn hàng khớp với mã "${code}".`);
      return;
    }
    setVerifiedOrder(result);
  };

  // D23 — Verification Success Screen
  if (verifiedOrder) {
    return (
      <SafeAreaView style={styles.successSafe} edges={['top']}>
        <YStack flex={1} p={20} gap={16} style={styles.successCenter}>
          <View style={styles.successIconBox}>
            <Ionicons name="checkmark-circle" size={76} color={colors.primary} />
          </View>

          <View style={styles.matchBadge}>
            <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
              D23 • Khớp mã QR 100%
            </AppText>
          </View>

          <AppText variant="h2" color="text" align="center" style={styles.successTitle}>
            Xác nhận nhận đồ thành công!
          </AppText>

          <View style={styles.successCard}>
            <AppText variant="subhead" color="text" weight="700">
              {verifiedOrder.title}
            </AppText>
            <AppText variant="caption" color="textMuted">
              {`${verifiedOrder.orderCode} • Mã QR: ${verifiedOrder.qrCodeToken}`}
            </AppText>
            <View style={styles.rewardBanner}>
              <Ionicons name="sparkles" size={18} color={colors.primary} />
              <AppText variant="caption" color="primaryDark" weight="700" style={styles.flex1}>
                {`Đã cộng +${verifiedOrder.ecoPointsEarned} EcoPoints & ghi nhận -${verifiedOrder.co2SavedKg} kg CO₂e vào Tác động xanh (E01–E02)!`}
              </AppText>
            </View>
          </View>

          <YStack gap={10} style={styles.fullWidth}>
            <Button
              label="Đánh giá trải nghiệm 1–5 sao (D25)"
              onPress={() =>
                router.replace(`/orders/${verifiedOrder.id}` as Href)
              }
            />
            <Button
              label="Về lịch sử đơn hàng (D24)"
              variant="outline"
              onPress={() => router.replace('/(tabs)/orders' as Href)}
            />
          </YStack>
        </YStack>
      </SafeAreaView>
    );
  }

  // D22 — Seller QR Scanner View
  return (
    <SafeAreaView style={styles.darkSafe} edges={['top']}>
      <YStack flex={1} p={16} gap={14}>
        <XStack style={styles.topRow}>
          <Pressable
            onPress={() => router.back()}
            style={styles.darkIconBtn}
            accessibilityRole="button"
          >
            <Ionicons name="arrow-back" size={20} color={colors.white} />
          </Pressable>

          <YStack flex={1}>
            <AppText variant="subhead" color="white" weight="700" numberOfLines={1}>
              D22 • Quét mã QR giao món
            </AppText>
            <AppText variant="caption" color="#9ca3af" numberOfLines={1}>
              Camera đang hoạt động • Xác thực đầu cuối
            </AppText>
          </YStack>

          <Pressable
            onPress={() => setFlashOn((prev) => !prev)}
            style={[styles.flashBtn, flashOn && styles.flashBtnOn]}
            accessibilityRole="button"
          >
            <Ionicons
              name={flashOn ? 'flash' : 'flash-outline'}
              size={16}
              color={flashOn ? colors.text : colors.white}
            />
            <AppText
              variant="caption"
              color={flashOn ? 'text' : 'white'}
              weight="700"
              numberOfLines={1}
            >
              {flashOn ? 'Đèn: Bật' : 'Đèn: Tắt'}
            </AppText>
          </Pressable>
        </XStack>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Scanner Viewfinder */}
          <View style={styles.scannerBox}>
            <View style={styles.viewfinderFrame}>
              <Ionicons name="qr-code-outline" size={84} color={colors.primary} />
            </View>
            <AppText variant="caption" color="white" weight="600" align="center">
              Đưa mã QR của người nhận (từ D20) vào khung xanh để đối soát tức thì
            </AppText>
          </View>

          {/* 1-Tap Emulator Simulation for Pending/Confirmed Orders */}
          <View style={styles.simCard}>
            <AppText variant="body" color="text" weight="700">
              Mô phỏng quét nhanh trên Emulator
            </AppText>
            <AppText variant="caption" color="textMuted">
              Chạm vào mã đơn đang chờ để mô phỏng quét QR khớp 100%:
            </AppText>

            {pendingOrders.length === 0 ? (
              <AppText variant="caption" color="textMuted">
                Hiện không có đơn chờ đối soát nào.
              </AppText>
            ) : (
              pendingOrders.map((ord) => (
                <Pressable
                  key={ord.id}
                  onPress={() => handleVerify(ord.qrCodeToken)}
                  style={styles.simOrderBtn}
                  accessibilityRole="button"
                >
                  <YStack flex={1}>
                    <AppText variant="body" color="text" weight="700" numberOfLines={1}>
                      {ord.title}
                    </AppText>
                    <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                      {`Mã QR: ${ord.qrCodeToken} • ${ord.orderCode}`}
                    </AppText>
                  </YStack>
                  <Ionicons name="scan-circle" size={26} color={colors.primary} />
                </Pressable>
              ))
            )}
          </View>

          {/* Manual Token Entry */}
          <View style={styles.simCard}>
            <Input
              label="Hoặc nhập mã thủ công"
              value={tokenInput}
              onChangeText={setTokenInput}
              placeholder="VD: ECO-8892-9472"
            />
            {errorMsg ? (
              <AppText variant="caption" color="error" weight="600">
                {errorMsg}
              </AppText>
            ) : null}
            <Button
              label="Xác thực mã QR"
              loading={verifying}
              onPress={() => handleVerify()}
            />
          </View>
        </ScrollView>
      </YStack>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  darkSafe: {
    flex: 1,
    backgroundColor: '#111827',
  },
  successSafe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topRow: {
    alignItems: 'center',
    gap: 10,
  },
  darkIconBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flashBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: '#1f2937',
  },
  flashBtnOn: {
    backgroundColor: '#fde68a',
  },
  scrollContent: {
    gap: 14,
    paddingBottom: 28,
  },
  scannerBox: {
    backgroundColor: '#1f2937',
    borderRadius: radius.xl,
    padding: 24,
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderColor: '#374151',
  },
  viewfinderFrame: {
    width: 170,
    height: 170,
    borderRadius: radius.lg,
    borderWidth: 3,
    borderColor: colors.primary,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  simCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 10,
  },
  simOrderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#a7f3d0',
    backgroundColor: colors.primarySoft,
  },
  successCenter: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  successIconBox: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchBadge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  successTitle: {
    fontSize: 24,
    lineHeight: 30,
  },
  successCard: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 8,
  },
  rewardBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: 10,
  },
  flex1: {
    flex: 1,
  },
  fullWidth: {
    width: '100%',
  },
});
