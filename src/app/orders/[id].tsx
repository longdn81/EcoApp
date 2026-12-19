import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { XStack, YStack } from 'tamagui';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import { formatVnd } from '@/models/marketplace';
import {
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
} from '@/models/ordersAndImpact';
import { AppText, Button, Input } from '@/shared/components';
import { useEcoSaveStore } from '@/stores/useEcoSaveStore';

const REVIEW_TAGS = ['Tươi ngon', 'Đúng giờ', 'Thân thiện', 'Đóng gói xanh'];

export default function OrderDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const orders = useEcoSaveStore((s) => s.orders);
  const submitOrderReview = useEcoSaveStore((s) => s.submitOrderReview);

  const order = useMemo(
    () => orders.find((o) => o.id === id) ?? orders[0],
    [id, orders]
  );

  const [rating, setRating] = useState<number>(order?.rating ?? 5);
  const [selectedTags, setSelectedTags] = useState<string[]>(['Tươi ngon']);
  const [comment, setComment] = useState<string>(order?.reviewComment ?? '');
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);

  if (!order) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <YStack flex={1} p={16} gap={12} style={styles.centered}>
          <AppText variant="subhead" color="text">
            Không tìm thấy đơn hàng
          </AppText>
          <Button label="Quay lại" onPress={() => router.back()} />
        </YStack>
      </SafeAreaView>
    );
  }

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmitReview = async () => {
    setSubmittingReview(true);
    const fullComment = [selectedTags.join(', '), comment.trim()]
      .filter(Boolean)
      .join(' — ');
    await submitOrderReview(order.id, rating, fullComment || 'Trải nghiệm tuyệt vời!');
    setSubmittingReview(false);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <YStack flex={1} p={16} gap={12}>
        <XStack gap={10} style={styles.inlineCenter}>
          <Pressable
            onPress={() => router.back()}
            style={styles.iconBtn}
            accessibilityRole="button"
            accessibilityLabel="Quay lại"
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>
          <YStack flex={1}>
            <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
              Chi tiết đơn hàng
            </AppText>
            <AppText variant="caption" color="textMuted" numberOfLines={1}>
              {`D19 • ${order.orderCode}`}
            </AppText>
          </YStack>
        </XStack>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <View style={styles.card}>
            <XStack style={styles.spaceBetween}>
              <AppText variant="subhead" color="text" weight="700" style={styles.flex1}>
                {order.title}
              </AppText>
              <View style={styles.statusPill}>
                <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                  {ORDER_STATUS_LABEL[order.status]}
                </AppText>
              </View>
            </XStack>

            <AppText variant="body" color="textMuted">
              {order.merchantName}
            </AppText>

            <XStack gap={8} style={styles.inlineCenter}>
              <Ionicons name="location-outline" size={16} color={colors.primaryDark} />
              <AppText variant="caption" color="text" style={styles.flex1}>
                {`${order.pickupAddress} (${order.distanceLabel})`}
              </AppText>
            </XStack>

            <XStack gap={8} style={styles.inlineCenter}>
              <Ionicons name="time-outline" size={16} color={colors.primaryDark} />
              <AppText variant="caption" color="text">
                {`Khung giờ nhận: ${order.pickupSlot}`}
              </AppText>
            </XStack>

            <XStack gap={8} style={styles.inlineCenter}>
              <Ionicons name="wallet-outline" size={16} color={colors.primaryDark} />
              <AppText variant="caption" color="text">
                {`${PAYMENT_METHOD_LABEL[order.paymentMethod]} • ${
                  order.totalPrice === 0 ? 'Miễn phí 0đ' : formatVnd(order.totalPrice)
                }`}
              </AppText>
            </XStack>

            <View style={styles.impactBox}>
              <Ionicons name="leaf" size={16} color={colors.primary} />
              <AppText variant="caption" color="primaryDark" weight="700" style={styles.flex1}>
                {`Giảm ${order.co2SavedKg} kg CO₂e • Nhận +${order.ecoPointsEarned} EcoPoints khi hoàn tất`}
              </AppText>
            </View>
          </View>

          {/* Navigation to D20 QR & D21 Directions */}
          <XStack gap={10}>
            <Button
              label="Mở mã QR (D20)"
              onPress={() => router.push(`/orders/qr/${order.id}` as Href)}
              style={styles.flex1}
            />
            <Button
              label="Chỉ đường (D21)"
              variant="outline"
              onPress={() =>
                router.push(`/orders/directions/${order.id}` as Href)
              }
              style={styles.flex1}
            />
          </XStack>

          {/* D25: 1-5 Star Review Section (unlocked when COMPLETED) */}
          {order.status === 'COMPLETED' ? (
            <View style={styles.card}>
              <AppText variant="subhead" color="text" weight="700">
                {order.reviewed
                  ? 'D25 • Đánh giá của bạn đã được ghi nhận'
                  : 'D25 • Đánh giá trải nghiệm giải cứu (1–5 sao)'}
              </AppText>

              <XStack gap={10} style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Pressable
                    key={star}
                    disabled={order.reviewed}
                    onPress={() => setRating(star)}
                    accessibilityRole="button"
                  >
                    <Ionicons
                      name={star <= rating ? 'star' : 'star-outline'}
                      size={30}
                      color={colors.warning}
                    />
                  </Pressable>
                ))}
              </XStack>

              {!order.reviewed ? (
                <>
                  <View style={styles.tagWrap}>
                    {REVIEW_TAGS.map((tag) => {
                      const active = selectedTags.includes(tag);
                      return (
                        <Pressable
                          key={tag}
                          onPress={() => toggleTag(tag)}
                          style={[styles.tagChip, active && styles.tagChipActive]}
                          accessibilityRole="button"
                        >
                          <AppText
                            variant="caption"
                            color={active ? 'white' : 'text'}
                            weight="600"
                            numberOfLines={1}
                          >
                            {tag}
                          </AppText>
                        </Pressable>
                      );
                    })}
                  </View>

                  <Input
                    label="Nhận xét thêm"
                    value={comment}
                    onChangeText={setComment}
                    placeholder="Bánh ngon, chủ quán thân thiện..."
                  />

                  <Button
                    label="Gửi đánh giá 1–5 sao"
                    loading={submittingReview}
                    onPress={handleSubmitReview}
                  />
                </>
              ) : (
                <AppText variant="caption" color="textMuted">
                  {order.reviewComment || 'Cảm ơn bạn đã góp ý cho cộng đồng EcoSave!'}
                </AppText>
              )}
            </View>
          ) : (
            <Button
              label="Mở màn Quét QR phía người bán (D22)"
              variant="secondary"
              onPress={() => router.push('/orders/scan-qr' as Href)}
            />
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
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  inlineCenter: {
    alignItems: 'center',
  },
  spaceBetween: {
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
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
    gap: 14,
    paddingBottom: 28,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 10,
  },
  statusPill: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  impactBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: 10,
  },
  starsRow: {
    justifyContent: 'center',
    paddingVertical: 4,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  tagChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
});
