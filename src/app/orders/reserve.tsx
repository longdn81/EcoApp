import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { XStack, YStack } from 'tamagui';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import { useMarketplaceController } from '@/hooks/useMarketplaceController';
import { formatDistance, formatVnd } from '@/models/marketplace';
import {
  PAYMENT_METHOD_LABEL,
  type PaymentMethod,
  type RescueOrder,
} from '@/models/ordersAndImpact';
import { AppText, Button, PickupTimeSlotPicker } from '@/shared/components';
import { useEcoSaveStore } from '@/stores/useEcoSaveStore';

const PAYMENT_OPTIONS: {
  key: PaymentMethod;
  title: string;
  subtitle: string;
  badge?: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    key: 'MOMO',
    title: 'Ví MoMo',
    subtitle: 'Giữ chỗ tức thì • Hoàn 5% EcoPoints',
    badge: 'Khuyên dùng',
    icon: 'wallet-outline',
  },
  {
    key: 'CASH',
    title: 'Tiền mặt khi nhận hàng',
    subtitle: 'Thanh toán trực tiếp tại quầy khi đưa mã QR',
    icon: 'cash-outline',
  },
  {
    key: 'ZALOPAY',
    title: 'Ví điện tử ZaloPay',
    subtitle: 'Quét mã nhanh chóng qua ứng dụng Zalo',
    icon: 'card-outline',
  },
  {
    key: 'ECOPOINTS',
    title: 'Điểm xanh EcoPoints',
    subtitle: 'Dùng điểm thưởng tích lũy để đổi suất giải cứu',
    icon: 'leaf-outline',
  },
];

export default function ReserveFlowScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { offerId } = useLocalSearchParams<{ offerId?: string }>();
  const market = useMarketplaceController();
  const createOrder = useEcoSaveStore((s) => s.createOrder);
  const ecoPoints = useEcoSaveStore((s) => s.impact.ecoPoints);

  const offer = useMemo(() => market.getOfferById(offerId), [market, offerId]);
  const isFree = offer.type === 'community_free';
  const maxQty = Math.max(1, offer.remainingStock);

  const [step, setStep] = useState<'D15' | 'D16' | 'D17' | 'D18'>('D15');
  const [quantity, setQuantity] = useState<number>(1);
  const [selectedSlotId, setSelectedSlotId] = useState<string>(
    offer.pickupSlots.find((s) => s.remaining > 0)?.id ??
      offer.pickupSlots[0]?.id ??
      ''
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    isFree ? 'CASH' : 'MOMO'
  );
  const [createdOrder, setCreatedOrder] = useState<RescueOrder | null>(null);
  const [countdownSec, setCountdownSec] = useState<number>(15 * 60);
  const [copied, setCopied] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (step !== 'D18') return;
    const timer = setInterval(() => {
      setCountdownSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step]);

  const selectedSlotLabel =
    offer.pickupSlots.find((s) => s.id === selectedSlotId)?.label ??
    offer.pickupSlots[0]?.label ??
    '18:00 – 19:00';

  const totalPrice = offer.discountedPrice * quantity;
  const totalCo2 = Number((offer.co2SavedKg * quantity).toFixed(1));
  const totalSaved = Math.max(
    0,
    (offer.originalPrice - offer.discountedPrice) * quantity
  );

  const handleFinalizeOrder = async () => {
    setSubmitting(true);
    const order = await createOrder({
      offerId: offer.id,
      title: offer.title,
      merchantName: offer.merchantName,
      pickupAddress: offer.pickupAddress,
      distanceLabel: formatDistance(offer.distanceMeters),
      pickupSlot: `${selectedSlotLabel} Hôm nay`,
      quantity,
      totalPrice,
      paymentMethod,
      co2SavedKg: totalCo2,
      foodSavedKg: Number((0.7 * quantity).toFixed(1)),
      moneySavedVnd: totalSaved,
    });
    setCreatedOrder(order);
    setCountdownSec(15 * 60);
    setSubmitting(false);
    setStep('D18');
  };

  const mins = String(Math.floor(countdownSec / 60)).padStart(2, '0');
  const secs = String(countdownSec % 60).padStart(2, '0');

  const headerTitle =
    step === 'D15'
      ? 'D15 • Đặt giữ thực phẩm'
      : step === 'D16'
        ? 'D16 • Xác nhận đơn hàng'
        : step === 'D17'
          ? 'D17 • Chọn thanh toán'
          : 'D18 • Đặt hàng thành công';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <YStack flex={1}>
        <XStack style={styles.topBar}>
          <Pressable
            onPress={() => {
              if (step === 'D15' || step === 'D18') {
                router.back();
              } else if (step === 'D16') {
                setStep('D15');
              } else if (step === 'D17') {
                setStep('D16');
              }
            }}
            style={styles.iconBtn}
            accessibilityRole="button"
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>
          <AppText variant="subhead" color="text" weight="700" numberOfLines={1} style={styles.flex1}>
            {headerTitle}
          </AppText>
        </XStack>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 16) + 92 },
          ]}
        >
          {/* D15: Reserve Quantity & Pickup Window */}
          {step === 'D15' ? (
            <YStack gap={14}>
              <View style={styles.card}>
                <XStack gap={12}>
                  <Image source={{ uri: offer.imageUrl }} style={styles.thumb} />
                  <YStack flex={1} gap={4}>
                    <View style={styles.pillBadge}>
                      <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                        {isFree ? '0đ Miễn phí' : `Cứu trợ -${offer.discountPercent}%`}
                      </AppText>
                    </View>
                    <AppText variant="body" color="text" weight="700" numberOfLines={2}>
                      {offer.title}
                    </AppText>
                    <AppText variant="caption" color="textMuted" numberOfLines={1}>
                      {`${offer.merchantName} • ${formatDistance(offer.distanceMeters)}`}
                    </AppText>
                  </YStack>
                </XStack>
              </View>

              <View style={styles.card}>
                <XStack style={styles.spaceBetween}>
                  <YStack>
                    <AppText variant="body" color="text" weight="700">
                      Số lượng đặt giữ
                    </AppText>
                    <AppText variant="caption" color="textMuted">
                      {`Tối đa ${maxQty} suất theo chính sách Fair-share`}
                    </AppText>
                  </YStack>

                  <XStack gap={12} style={styles.inlineCenter}>
                    <Pressable
                      onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                      style={styles.qtyBtn}
                      accessibilityRole="button"
                    >
                      <Ionicons name="remove" size={18} color={colors.text} />
                    </Pressable>
                    <AppText variant="subhead" color="text" weight="700">
                      {String(quantity)}
                    </AppText>
                    <Pressable
                      onPress={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                      style={styles.qtyBtnPrimary}
                      accessibilityRole="button"
                    >
                      <Ionicons name="add" size={18} color={colors.white} />
                    </Pressable>
                  </XStack>
                </XStack>
              </View>

              <View style={styles.card}>
                <PickupTimeSlotPicker
                  slots={offer.pickupSlots}
                  selectedSlotId={selectedSlotId}
                  onSelectSlot={setSelectedSlotId}
                />
              </View>

              <View style={styles.noticeBox}>
                <Ionicons name="scale-outline" size={18} color={colors.primaryDark} />
                <AppText variant="caption" color="primaryDark" style={styles.flex1}>
                  Chính sách chia sẻ công bằng (Fair-share): Vui lòng chỉ đặt đúng lượng bạn có thể dùng hết trong ngày.
                </AppText>
              </View>
            </YStack>
          ) : null}

          {/* D16: Confirm Order Summary */}
          {step === 'D16' ? (
            <YStack gap={14}>
              <View style={styles.card}>
                <AppText variant="subhead" color="text" weight="700">
                  Tóm tắt đơn giải cứu
                </AppText>
                <XStack style={styles.spaceBetween}>
                  <AppText variant="body" color="textMuted">
                    Món ăn
                  </AppText>
                  <AppText variant="body" color="text" weight="700" numberOfLines={1} style={styles.rightVal}>
                    {offer.title}
                  </AppText>
                </XStack>
                <XStack style={styles.spaceBetween}>
                  <AppText variant="body" color="textMuted">
                    Số lượng
                  </AppText>
                  <AppText variant="body" color="text" weight="700">
                    {`${quantity} suất`}
                  </AppText>
                </XStack>
                <XStack style={styles.spaceBetween}>
                  <AppText variant="body" color="textMuted">
                    Khung giờ nhận
                  </AppText>
                  <AppText variant="body" color="primaryDark" weight="700">
                    {`${selectedSlotLabel} Hôm nay`}
                  </AppText>
                </XStack>
                <XStack style={styles.spaceBetween}>
                  <AppText variant="body" color="textMuted">
                    Điểm nhận
                  </AppText>
                  <AppText variant="caption" color="text" numberOfLines={2} style={styles.rightVal}>
                    {offer.pickupAddress}
                  </AppText>
                </XStack>
              </View>

              <View style={styles.card}>
                <XStack style={styles.spaceBetween}>
                  <AppText variant="body" color="textMuted">
                    Tổng thanh toán
                  </AppText>
                  <AppText variant="subhead" color="primaryDark" weight="700">
                    {totalPrice === 0 ? 'Miễn phí 0đ' : formatVnd(totalPrice)}
                  </AppText>
                </XStack>
                <XStack style={styles.spaceBetween}>
                  <AppText variant="caption" color="textMuted">
                    Tác động môi trường
                  </AppText>
                  <AppText variant="caption" color="primaryDark" weight="700">
                    {`Giảm ${totalCo2} kg CO₂e`}
                  </AppText>
                </XStack>
              </View>
            </YStack>
          ) : null}

          {/* D17: Payment Selection */}
          {step === 'D17' ? (
            <YStack gap={12}>
              <View style={styles.summaryStrip}>
                <YStack flex={1}>
                  <AppText variant="caption" color="textMuted">
                    Cần thanh toán
                  </AppText>
                  <AppText variant="subhead" color="primaryDark" weight="700">
                    {totalPrice === 0 ? '0đ (Miễn phí)' : formatVnd(totalPrice)}
                  </AppText>
                </YStack>
                <AppText variant="caption" color="primaryDark" weight="700">
                  {`Số dư: ${ecoPoints.toLocaleString('vi-VN')} EcoPoints`}
                </AppText>
              </View>

              {PAYMENT_OPTIONS.map((opt) => {
                const active = paymentMethod === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setPaymentMethod(opt.key)}
                    style={[styles.payCard, active && styles.payCardActive]}
                    accessibilityRole="button"
                  >
                    <View style={[styles.payIcon, active && styles.payIconActive]}>
                      <Ionicons
                        name={opt.icon}
                        size={20}
                        color={active ? colors.white : colors.primaryDark}
                      />
                    </View>
                    <YStack flex={1} gap={2}>
                      <XStack gap={6} style={styles.inlineCenter}>
                        <AppText variant="body" color="text" weight="700" numberOfLines={1}>
                          {opt.title}
                        </AppText>
                        {opt.badge ? (
                          <View style={styles.pillBadge}>
                            <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                              {opt.badge}
                            </AppText>
                          </View>
                        ) : null}
                      </XStack>
                      <AppText variant="caption" color="textMuted">
                        {opt.subtitle}
                      </AppText>
                    </YStack>
                    <Ionicons
                      name={active ? 'radio-button-on' : 'radio-button-off'}
                      size={20}
                      color={active ? colors.primary : colors.textMuted}
                    />
                  </Pressable>
                );
              })}
            </YStack>
          ) : null}

          {/* D18: Order Success + Live Hold Countdown */}
          {step === 'D18' && createdOrder ? (
            <YStack gap={14} style={styles.successWrap}>
              <View style={styles.successCircle}>
                <Ionicons name="checkmark-circle" size={64} color={colors.primary} />
              </View>

              <AppText variant="h2" color="text" align="center" style={styles.successTitle}>
                Đặt giữ thành công!
              </AppText>

              <View style={styles.countdownCard}>
                <AppText variant="caption" color="primaryDark" weight="700">
                  Thời gian giữ suất ưu tiên
                </AppText>
                <AppText variant="h2" color="primaryDark">
                  {`${mins}:${secs}`}
                </AppText>
                <XStack gap={8} style={styles.inlineCenter}>
                  <AppText variant="body" color="text" weight="700">
                    {createdOrder.orderCode}
                  </AppText>
                  <Pressable
                    onPress={() => setCopied(true)}
                    style={styles.copyChip}
                    accessibilityRole="button"
                  >
                    <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                      {copied ? 'Đã sao chép' : 'Sao chép'}
                    </AppText>
                  </Pressable>
                </XStack>
              </View>

              <View style={styles.card}>
                <AppText variant="body" color="text" weight="700">
                  {createdOrder.title}
                </AppText>
                <AppText variant="caption" color="textMuted">
                  {`${createdOrder.merchantName} • ${createdOrder.pickupAddress}`}
                </AppText>
                <AppText variant="caption" color="primaryDark" weight="700">
                  {`Khung giờ: ${createdOrder.pickupSlot} • ${PAYMENT_METHOD_LABEL[createdOrder.paymentMethod]}`}
                </AppText>
                <View style={styles.noticeBox}>
                  <Ionicons name="sparkles" size={16} color={colors.primary} />
                  <AppText variant="caption" color="primaryDark" weight="700" style={styles.flex1}>
                    {`Tác động xanh: +${createdOrder.ecoPointsEarned} EcoPoints & giảm ${createdOrder.co2SavedKg} kg CO₂e`}
                  </AppText>
                </View>
              </View>

              <YStack gap={10} style={styles.fullWidth}>
                <Button
                  label="Mở mã QR nhận món ngay (D20)"
                  onPress={() =>
                    router.replace(`/orders/qr/${createdOrder.id}` as Href)
                  }
                />
                <Button
                  label="Xem chi tiết đơn hàng (D19)"
                  variant="outline"
                  onPress={() =>
                    router.replace(`/orders/${createdOrder.id}` as Href)
                  }
                />
              </YStack>
            </YStack>
          ) : null}
        </ScrollView>

        {step !== 'D18' ? (
          <View
            style={[
              styles.bottomBar,
              { paddingBottom: Math.max(insets.bottom, 12) + 4 },
            ]}
          >
            <YStack>
              <AppText variant="caption" color="textMuted" numberOfLines={1}>
                Tổng cộng
              </AppText>
              <AppText variant="subhead" color="primaryDark" weight="700" numberOfLines={1}>
                {totalPrice === 0 ? '0đ' : formatVnd(totalPrice)}
              </AppText>
            </YStack>

            <Button
              label={
                step === 'D15'
                  ? 'Tiếp tục xác nhận'
                  : step === 'D16'
                    ? 'Chọn thanh toán'
                    : 'Xác nhận đặt giữ'
              }
              loading={submitting}
              onPress={() => {
                if (step === 'D15') setStep('D16');
                else if (step === 'D16') setStep('D17');
                else handleFinalizeOrder();
              }}
              style={styles.flex1}
            />
          </View>
        ) : null}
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 10,
    width: '100%',
  },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  pillBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  spaceBetween: {
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  inlineCenter: {
    alignItems: 'center',
  },
  qtyBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnPrimary: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: 12,
  },
  rightVal: {
    flex: 1,
    textAlign: 'right',
  },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  payCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.md,
  },
  payCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  payIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payIconActive: {
    backgroundColor: colors.primary,
  },
  successWrap: {
    alignItems: 'center',
  },
  successCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    fontSize: 26,
    lineHeight: 32,
  },
  countdownCard: {
    width: '100%',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#a7f3d0',
    padding: spacing.md,
    alignItems: 'center',
    gap: 6,
  },
  copyChip: {
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  fullWidth: {
    width: '100%',
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: spacing.md,
    paddingTop: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
