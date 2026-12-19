import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import {
  formatDistance,
  formatVnd,
  type MarketplaceItem,
} from '@/models/marketplace';

import { AppText } from './AppText';

export interface SurpriseBagCardProps {
  readonly item: MarketplaceItem;
  readonly isFavorite: boolean;
  readonly onToggleFavorite: (id: string) => void;
  readonly onPress: (item: MarketplaceItem) => void;
}

export function SurpriseBagCard({
  item,
  isFavorite,
  onToggleFavorite,
  onPress,
}: SurpriseBagCardProps) {
  const rescuedCount = Math.max(item.totalStock - item.remainingStock, 0);
  const progressPercent =
    item.totalStock > 0
      ? Math.min(Math.round((rescuedCount / item.totalStock) * 100), 100)
      : 100;
  const isSoldOut = item.remainingStock <= 0;

  return (
    <Pressable
      onPress={() => onPress(item)}
      style={[styles.card, isSoldOut && styles.cardSoldOut]}
      accessibilityRole="button"
    >
      <View style={styles.topRow}>
        <Image source={{ uri: item.imageUrl }} style={styles.thumb} />

        <View style={styles.infoCol}>
          <View style={styles.badgeRow}>
            <View style={styles.guaranteePill}>
              <Ionicons name="sparkles" size={12} color={colors.primaryDark} />
              <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                Bảo đảm EcoSave
              </AppText>
            </View>

            <Pressable
              onPress={() => onToggleFavorite(item.id)}
              hitSlop={8}
              accessibilityRole="button"
            >
              <Ionicons
                name={isFavorite ? 'heart' : 'heart-outline'}
                size={20}
                color={isFavorite ? colors.error : colors.textMuted}
              />
            </Pressable>
          </View>

          <AppText variant="body" color="text" weight="700" numberOfLines={2}>
            {item.title}
          </AppText>

          <AppText variant="caption" color="textMuted" numberOfLines={1}>
            {`${item.merchantName} • ${formatDistance(item.distanceMeters)}`}
          </AppText>
        </View>
      </View>

      {item.estimatedContents ? (
        <View style={styles.estimateBox}>
          <Ionicons name="cube-outline" size={14} color={colors.primaryDark} />
          <AppText
            variant="caption"
            color="text"
            numberOfLines={2}
            style={styles.estimateText}
          >
            {`Ước tính: ${item.estimatedContents}`}
          </AppText>
        </View>
      ) : null}

      <View style={styles.progressSection}>
        <View style={styles.progressHeader}>
          <AppText variant="caption" color="textMuted" numberOfLines={1}>
            {`Đã giải cứu ${rescuedCount}/${item.totalStock} túi`}
          </AppText>
          <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
            {item.pickupSlots[0]?.label ?? 'Hôm nay'}
          </AppText>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
        </View>
      </View>

      <View style={styles.footerRow}>
        <View style={styles.priceGroup}>
          <AppText variant="subhead" color="primaryDark" weight="700" numberOfLines={1}>
            {formatVnd(item.discountedPrice)}
          </AppText>
          <AppText
            variant="caption"
            color="textMuted"
            style={styles.strike}
            numberOfLines={1}
          >
            {formatVnd(item.originalPrice)}
          </AppText>
          <View style={styles.discountPill}>
            <AppText variant="caption" color="white" weight="700" numberOfLines={1}>
              {`-${item.discountPercent}%`}
            </AppText>
          </View>
        </View>

        <View style={[styles.ctaBtn, isSoldOut && styles.ctaBtnDisabled]}>
          <AppText variant="caption" color="white" weight="700" numberOfLines={1}>
            {isSoldOut ? 'Hết túi' : 'Mở túi ngay'}
          </AppText>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 12,
    elevation: 2,
  },
  cardSoldOut: {
    opacity: 0.7,
  },
  topRow: {
    flexDirection: 'row',
    gap: 12,
  },
  thumb: {
    width: 84,
    height: 84,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
  },
  infoCol: {
    flex: 1,
    gap: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  guaranteePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  estimateBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: 10,
  },
  estimateText: {
    flex: 1,
  },
  progressSection: {
    gap: 6,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressTrack: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  priceGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  strike: {
    textDecorationLine: 'line-through',
  },
  discountPill: {
    backgroundColor: colors.error,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  ctaBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.md,
  },
  ctaBtnDisabled: {
    backgroundColor: colors.textMuted,
  },
});
