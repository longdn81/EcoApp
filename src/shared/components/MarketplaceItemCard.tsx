import { Ionicons } from '@expo/vector-icons';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';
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

export type { MarketplaceItem };

export type MarketplaceItemCardProps = Omit<PressableProps, 'style' | 'onPress'> & {
  readonly item: MarketplaceItem;
  readonly isFavorite?: boolean;
  readonly onToggleFavorite?: (itemId: string) => void;
  readonly onPress?: (item: MarketplaceItem) => void;
  readonly style?: StyleProp<ViewStyle>;
};

export function MarketplaceItemCard({
  item,
  isFavorite = false,
  onToggleFavorite,
  onPress,
  style,
  ...props
}: MarketplaceItemCardProps) {
  const isSoldOut = item.remainingStock <= 0;
  const isLowStock = item.remainingStock > 0 && item.remainingStock <= 3;

  const badgeLabel =
    item.type === 'community_free'
      ? '0đ Miễn phí'
      : item.type === 'surprise_bag'
        ? `Túi mù -${item.discountPercent}%`
        : `Giảm -${item.discountPercent}%`;

  const stockLabel = isSoldOut
    ? 'Đã hết suất'
    : isLowStock
      ? `Sắp hết • còn ${item.remainingStock} suất`
      : `Còn ${item.remainingStock} suất`;

  return (
    <Pressable
      {...props}
      style={[styles.card, isSoldOut && styles.cardSoldOut, style]}
      onPress={() => onPress?.(item)}
      accessibilityRole="button"
    >
      <View style={styles.imageWrap}>
        <Image source={{ uri: item.imageUrl }} style={styles.image} />

        <View
          style={[
            styles.promoBadge,
            item.type === 'community_free' && styles.promoBadgeFree,
            isSoldOut && styles.promoBadgeSoldOut,
          ]}
        >
          <AppText variant="caption" color="white" weight="700" numberOfLines={1}>
            {isSoldOut ? 'Hết suất' : badgeLabel}
          </AppText>
        </View>

        {onToggleFavorite ? (
          <Pressable
            onPress={() => onToggleFavorite(item.id)}
            style={styles.heartButton}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Yêu thích món ăn"
          >
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={18}
              color={isFavorite ? colors.error : colors.text}
            />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.content}>
        <View style={styles.headerRow}>
          <AppText
            variant="caption"
            weight="600"
            color="textMuted"
            numberOfLines={1}
            style={styles.merchantText}
          >
            {item.merchantName}
          </AppText>

          <View style={styles.distancePill}>
            <Ionicons name="location-outline" size={12} color={colors.primaryDark} />
            <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
              {formatDistance(item.distanceMeters)}
            </AppText>
          </View>
        </View>

        <AppText
          variant="subhead"
          color="text"
          weight="700"
          style={styles.title}
          numberOfLines={2}
        >
          {item.title}
        </AppText>

        <View style={styles.priceRow}>
          <AppText
            variant="subhead"
            color={item.type === 'community_free' ? 'info' : 'primaryDark'}
            weight="700"
            numberOfLines={1}
          >
            {item.discountedPrice === 0
              ? 'Miễn phí 0đ'
              : formatVnd(item.discountedPrice)}
          </AppText>
          {item.originalPrice > item.discountedPrice ? (
            <AppText
              variant="caption"
              color="textMuted"
              style={styles.strikePrice}
              numberOfLines={1}
            >
              {formatVnd(item.originalPrice)}
            </AppText>
          ) : null}
        </View>

        <View style={styles.metaRow}>
          <View
            style={[
              styles.stockPill,
              isSoldOut && styles.stockPillSoldOut,
              isLowStock && styles.stockPillLow,
            ]}
          >
            <AppText
              variant="caption"
              color={isSoldOut ? 'textMuted' : isLowStock ? 'error' : 'primaryDark'}
              weight="600"
              numberOfLines={1}
            >
              {stockLabel}
            </AppText>
          </View>

          <View style={[styles.actionButton, isSoldOut && styles.actionButtonDisabled]}>
            <AppText variant="caption" color="white" weight="700" numberOfLines={1}>
              {isSoldOut
                ? 'Hết suất'
                : item.type === 'community_free'
                  ? 'Xin nhận'
                  : 'Đặt giữ'}
            </AppText>
          </View>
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
    overflow: 'hidden',
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  cardSoldOut: {
    opacity: 0.72,
  },
  imageWrap: {
    position: 'relative',
  },
  image: {
    width: '100%',
    height: 164,
    backgroundColor: colors.primarySoft,
  },
  promoBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  promoBadgeFree: {
    backgroundColor: colors.info,
  },
  promoBadgeSoldOut: {
    backgroundColor: colors.textMuted,
  },
  heartButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: spacing.md,
    gap: 6,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  merchantText: {
    flex: 1,
  },
  distancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  title: {
    fontSize: 16,
    lineHeight: 22,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  strikePrice: {
    textDecorationLine: 'line-through',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    gap: spacing.sm,
  },
  stockPill: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.md,
    flexShrink: 1,
  },
  stockPillLow: {
    backgroundColor: colors.errorSoft,
  },
  stockPillSoldOut: {
    backgroundColor: colors.surfaceMuted,
  },
  actionButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.md,
  },
  actionButtonDisabled: {
    backgroundColor: colors.textMuted,
  },
});
