import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import { formatDistance } from '@/models/marketplace';

import { AppText } from './AppText';

export interface MerchantBadgeProps {
  readonly name: string;
  readonly rating: number;
  readonly reviewCount: number;
  readonly distanceMeters: number;
  readonly verified?: boolean;
  readonly subtitle?: string;
  readonly onPress?: () => void;
}

export function MerchantBadge({
  name,
  rating,
  reviewCount,
  distanceMeters,
  verified = true,
  subtitle,
  onPress,
}: MerchantBadgeProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={styles.container}
      accessibilityRole={onPress ? 'button' : 'none'}
    >
      <View style={styles.avatar}>
        <Ionicons name="storefront-outline" size={22} color={colors.primaryDark} />
      </View>

      <View style={styles.body}>
        <View style={styles.nameRow}>
          <AppText
            variant="body"
            color="text"
            weight="700"
            numberOfLines={1}
            style={styles.nameText}
          >
            {name}
          </AppText>
          {verified ? (
            <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
          ) : null}
        </View>

        {subtitle ? (
          <AppText variant="caption" color="textMuted" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}

        <View style={styles.metaRow}>
          <View style={styles.metaChip}>
            <Ionicons name="star" size={13} color={colors.warning} />
            <AppText variant="caption" color="text" weight="600" numberOfLines={1}>
              {`${rating.toFixed(1)} (${reviewCount})`}
            </AppText>
          </View>

          <View style={styles.metaChip}>
            <Ionicons name="location-outline" size={13} color={colors.primaryDark} />
            <AppText variant="caption" color="primaryDark" weight="600" numberOfLines={1}>
              {formatDistance(distanceMeters)}
            </AppText>
          </View>
        </View>
      </View>

      {onPress ? (
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nameText: {
    flexShrink: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 2,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
