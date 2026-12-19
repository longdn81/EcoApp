import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import { formatDistance, type MarketplaceItem } from '@/models/marketplace';

import { AppText } from './AppText';

export interface CommunityGiftCardProps {
  readonly item: MarketplaceItem;
  readonly isFavorite: boolean;
  readonly onToggleFavorite: (id: string) => void;
  readonly onPress: (item: MarketplaceItem) => void;
}

export function CommunityGiftCard({
  item,
  isFavorite,
  onToggleFavorite,
  onPress,
}: CommunityGiftCardProps) {
  const isSoldOut = item.remainingStock <= 0;

  return (
    <Pressable
      onPress={() => onPress(item)}
      style={[styles.card, isSoldOut && styles.cardSoldOut]}
      accessibilityRole="button"
    >
      <View style={styles.imageWrap}>
        <Image source={{ uri: item.imageUrl }} style={styles.image} />
        <View style={styles.freePill}>
          <Ionicons name="gift-outline" size={13} color={colors.white} />
          <AppText variant="caption" color="white" weight="700" numberOfLines={1}>
            Cho tặng 0đ
          </AppText>
        </View>
        <Pressable
          onPress={() => onToggleFavorite(item.id)}
          style={styles.heartBtn}
          hitSlop={8}
          accessibilityRole="button"
        >
          <Ionicons
            name={isFavorite ? 'heart' : 'heart-outline'}
            size={18}
            color={isFavorite ? colors.error : colors.text}
          />
        </Pressable>
      </View>

      <View style={styles.body}>
        <View style={styles.giverRow}>
          <View style={styles.giverLeft}>
            <Ionicons name="shield-checkmark" size={14} color={colors.primary} />
            <AppText
              variant="caption"
              color="primaryDark"
              weight="700"
              numberOfLines={1}
              style={styles.giverName}
            >
              {`${item.merchantName} • ${item.giverBadge ?? 'Thành viên Xanh'}`}
            </AppText>
          </View>
          <AppText variant="caption" color="textMuted" numberOfLines={1}>
            {item.postedAgo ?? 'Vừa đăng'}
          </AppText>
        </View>

        <AppText variant="subhead" color="text" weight="700" numberOfLines={2}>
          {item.title}
        </AppText>

        <AppText variant="caption" color="textMuted" numberOfLines={2}>
          {item.description}
        </AppText>

        <View style={styles.footerRow}>
          <View style={styles.metaGroup}>
            <View style={styles.metaItem}>
              <Ionicons name="location-outline" size={14} color={colors.primaryDark} />
              <AppText variant="caption" color="text" weight="600" numberOfLines={1}>
                {formatDistance(item.distanceMeters)}
              </AppText>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="cube-outline" size={14} color={colors.textMuted} />
              <AppText variant="caption" color="textMuted" numberOfLines={1}>
                {isSoldOut ? 'Đã hết suất' : `Còn ${item.remainingStock} phần`}
              </AppText>
            </View>
          </View>

          <View style={[styles.ctaBtn, isSoldOut && styles.ctaBtnDisabled]}>
            <AppText variant="caption" color="white" weight="700" numberOfLines={1}>
              {isSoldOut ? 'Hết suất' : 'Xin nhận'}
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
    height: 152,
    backgroundColor: colors.infoSoft,
  },
  freePill: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.info,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  heartBtn: {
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
  body: {
    padding: spacing.md,
    gap: 8,
  },
  giverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  giverLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  giverName: {
    flexShrink: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
    gap: 8,
  },
  metaGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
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
