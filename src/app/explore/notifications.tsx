import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { XStack, YStack } from 'tamagui';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import { useMarketplaceController } from '@/hooks/useMarketplaceController';
import type { RescueNotification } from '@/models/marketplace';
import { AppText } from '@/shared/components';

const NOTI_ICON: Record<
  RescueNotification['type'],
  { name: keyof typeof Ionicons.glyphMap; color: string; bg: string }
> = {
  flash_sale: { name: 'flash', color: colors.error, bg: colors.errorSoft },
  community_free: { name: 'gift', color: colors.info, bg: colors.infoSoft },
  surprise_bag: {
    name: 'bag-handle',
    color: colors.primaryDark,
    bg: colors.primarySoft,
  },
  wishlist: { name: 'heart', color: colors.warning, bg: colors.warningSoft },
};

export default function ExploreNotificationsScreen() {
  const router = useRouter();
  const controller = useMarketplaceController();

  const handleOpenNotification = (noti: RescueNotification) => {
    controller.markNotificationRead(noti.id);
    router.push(`/explore/${noti.targetOfferId}` as Href);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <YStack flex={1} p={16} gap={14}>
        <XStack style={styles.headerRow}>
          <XStack gap={10} style={styles.inlineCenter}>
            <Pressable
              onPress={() => router.back()}
              style={styles.backBtn}
              accessibilityRole="button"
              accessibilityLabel="Quay lại"
            >
              <Ionicons name="arrow-back" size={20} color={colors.text} />
            </Pressable>
            <YStack>
              <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
                Thông báo khám phá
              </AppText>
              <AppText variant="caption" color="textMuted" numberOfLines={1}>
                {`${controller.unreadNotificationCount} tin chưa đọc`}
              </AppText>
            </YStack>
          </XStack>

          <Pressable
            onPress={controller.markAllNotificationsRead}
            accessibilityRole="button"
          >
            <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
              Đọc tất cả
            </AppText>
          </Pressable>
        </XStack>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
          {controller.notifications.map((noti) => {
            const iconMeta = NOTI_ICON[noti.type];
            return (
              <Pressable
                key={noti.id}
                onPress={() => handleOpenNotification(noti)}
                style={[styles.card, !noti.read && styles.cardUnread]}
                accessibilityRole="button"
              >
                <View style={[styles.iconBox, { backgroundColor: iconMeta.bg }]}>
                  <Ionicons name={iconMeta.name} size={20} color={iconMeta.color} />
                </View>

                <YStack flex={1} gap={4}>
                  <XStack style={styles.titleRow}>
                    <AppText
                      variant="body"
                      color="text"
                      weight="700"
                      numberOfLines={1}
                      style={styles.notiTitle}
                    >
                      {noti.title}
                    </AppText>
                    {!noti.read ? <View style={styles.unreadDot} /> : null}
                  </XStack>

                  <AppText variant="caption" color="textMuted" numberOfLines={2}>
                    {noti.message}
                  </AppText>

                  <AppText variant="caption" color="primaryDark" weight="600" numberOfLines={1}>
                    {`${noti.timeAgo} • Xem ưu đãi`}
                  </AppText>
                </YStack>
              </Pressable>
            );
          })}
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
  },
  inlineCenter: {
    alignItems: 'center',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    gap: 10,
    paddingBottom: 24,
  },
  card: {
    flexDirection: 'row',
    gap: 12,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cardUnread: {
    backgroundColor: colors.primarySoft,
    borderColor: '#a7f3d0',
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  notiTitle: {
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
});
