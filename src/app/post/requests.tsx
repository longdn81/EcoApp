import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { XStack, YStack } from 'tamagui';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import type { PickupRequest } from '@/models/ordersAndImpact';
import { AppText, Button } from '@/shared/components';
import { useEcoSaveStore } from '@/stores/useEcoSaveStore';

type RequestFilter = 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED';

const FILTERS: { key: RequestFilter; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'PENDING', label: 'Chờ duyệt' },
  { key: 'APPROVED', label: 'Đã duyệt' },
  { key: 'REJECTED', label: 'Từ chối' },
];

const STATUS_STYLE: Record<
  PickupRequest['status'],
  { label: string; bg: string; color: string }
> = {
  PENDING: { label: 'Chờ duyệt', bg: colors.warningSoft, color: '#b45309' },
  APPROVED: { label: 'Đã duyệt', bg: colors.primarySoft, color: colors.primaryDark },
  REJECTED: { label: 'Đã từ chối', bg: colors.errorSoft, color: colors.error },
};

export default function PickupRequestsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const requests = useEcoSaveStore((s) => s.requests);
  const decideRequest = useEcoSaveStore((s) => s.decideRequest);

  const [filter, setFilter] = useState<RequestFilter>('ALL');
  const [selectedReq, setSelectedReq] = useState<PickupRequest | null>(null);

  const filtered = useMemo(
    () =>
      filter === 'ALL'
        ? requests
        : requests.filter((r) => r.status === filter),
    [filter, requests]
  );

  const handleDecision = async (
    reqId: string,
    decision: 'APPROVED' | 'REJECTED'
  ) => {
    await decideRequest(reqId, decision);
    setSelectedReq(null);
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
              Yêu cầu đặt nhận
            </AppText>
            <AppText variant="caption" color="textMuted" numberOfLines={1}>
              D13 & D14 • Duyệt người nhận món
            </AppText>
          </YStack>
        </XStack>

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
          {filtered.map((req) => {
            const badge = STATUS_STYLE[req.status];
            return (
              <Pressable
                key={req.id}
                onPress={() => setSelectedReq(req)}
                style={styles.card}
                accessibilityRole="button"
              >
                <XStack style={styles.spaceBetween}>
                  <XStack gap={8} style={styles.inlineCenter}>
                    <View style={styles.avatar}>
                      <Ionicons name="person" size={18} color={colors.primaryDark} />
                    </View>
                    <YStack>
                      <AppText variant="body" color="text" weight="700" numberOfLines={1}>
                        {req.buyerName}
                      </AppText>
                      <AppText variant="caption" color="textMuted" numberOfLines={1}>
                        {`★ ${req.buyerRating.toFixed(1)} • ${req.buyerRescuedCount} lần giải cứu`}
                      </AppText>
                    </YStack>
                  </XStack>

                  <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                    <AppText
                      variant="caption"
                      color={badge.color}
                      weight="700"
                      numberOfLines={1}
                    >
                      {badge.label}
                    </AppText>
                  </View>
                </XStack>

                <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                  {`${req.listingTitle} • SL: ${req.quantity}`}
                </AppText>
                <AppText variant="caption" color="textMuted" numberOfLines={2}>
                  {`"${req.note}"`}
                </AppText>
                <AppText variant="caption" color="textMuted" numberOfLines={1}>
                  {`Giờ ghé nhận: ${req.pickupSlot} • ${req.createdAt}`}
                </AppText>

                {req.status === 'PENDING' ? (
                  <XStack gap={8}>
                    <Button
                      label="Từ chối"
                      variant="outline"
                      onPress={() => handleDecision(req.id, 'REJECTED')}
                      style={styles.flex1}
                    />
                    <Button
                      label="Duyệt đơn"
                      onPress={() => handleDecision(req.id, 'APPROVED')}
                      style={styles.flex1}
                    />
                  </XStack>
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </YStack>

      {/* D14 Detail Request Modal */}
      <Modal
        visible={Boolean(selectedReq)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedReq(null)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { paddingBottom: Math.max(insets.bottom, 16) + 8 },
            ]}
          >
            {selectedReq ? (
              <>
                <XStack style={styles.spaceBetween}>
                  <AppText variant="subhead" color="text" weight="700">
                    D14 • Chi tiết yêu cầu đặt nhận
                  </AppText>
                  <Pressable onPress={() => setSelectedReq(null)} hitSlop={8}>
                    <Ionicons name="close" size={22} color={colors.textMuted} />
                  </Pressable>
                </XStack>

                <View style={styles.detailBox}>
                  <AppText variant="body" color="text" weight="700">
                    {selectedReq.buyerName}
                  </AppText>
                  <AppText variant="caption" color="primaryDark" weight="600">
                    {`Uy tín ★ ${selectedReq.buyerRating.toFixed(1)} • Đã giải cứu ${selectedReq.buyerRescuedCount} lần`}
                  </AppText>
                  <AppText variant="caption" color="textMuted">
                    {`Món: ${selectedReq.listingTitle} (${selectedReq.quantity} suất)`}
                  </AppText>
                  <AppText variant="caption" color="textMuted">
                    {`Khung giờ hẹn: ${selectedReq.pickupSlot}`}
                  </AppText>
                  <AppText variant="body" color="text">
                    {`Lời nhắn: "${selectedReq.note}"`}
                  </AppText>
                </View>

                {selectedReq.status === 'PENDING' ? (
                  <XStack gap={10}>
                    <Button
                      label="Từ chối"
                      variant="outline"
                      onPress={() => handleDecision(selectedReq.id, 'REJECTED')}
                      style={styles.flex1}
                    />
                    <Button
                      label="Duyệt yêu cầu"
                      onPress={() => handleDecision(selectedReq.id, 'APPROVED')}
                      style={styles.flex1}
                    />
                  </XStack>
                ) : (
                  <Button label="Đóng" onPress={() => setSelectedReq(null)} />
                )}
              </>
            ) : null}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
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
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  flex1: {
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(17,24,39,0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.md,
    gap: 14,
  },
  detailBox: {
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 6,
  },
});
