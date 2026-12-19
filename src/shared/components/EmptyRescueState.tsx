import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';

import { AppText } from './AppText';
import { Button } from './Button';

export interface EmptyRescueStateProps {
  readonly title?: string;
  readonly description?: string;
  readonly onExpandRadius?: () => void;
  readonly onResetFilters?: () => void;
}

export function EmptyRescueState({
  title = 'Không tìm thấy món ăn phù hợp',
  description = 'Thử nới rộng bán kính tìm kiếm lên 10km hoặc bỏ bớt bộ lọc chế độ ăn để xem thêm ưu đãi giải cứu quanh bạn.',
  onExpandRadius,
  onResetFilters,
}: EmptyRescueStateProps) {
  return (
    <View style={styles.container}>
      <View style={styles.iconCircle}>
        <Ionicons name="search-outline" size={32} color={colors.primaryDark} />
      </View>

      <AppText variant="subhead" color="text" weight="700" align="center">
        {title}
      </AppText>

      <AppText variant="body" color="textMuted" align="center" style={styles.desc}>
        {description}
      </AppText>

      <View style={styles.actions}>
        {onExpandRadius ? (
          <Button
            label="Nới rộng bán kính lên 10km"
            onPress={onExpandRadius}
            style={styles.fullBtn}
          />
        ) : null}
        {onResetFilters ? (
          <Button
            label="Đặt lại toàn bộ bộ lọc"
            variant="outline"
            onPress={onResetFilters}
            style={styles.fullBtn}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  desc: {
    fontSize: 14,
    lineHeight: 20,
  },
  actions: {
    width: '100%',
    gap: 8,
    marginTop: 6,
  },
  fullBtn: {
    width: '100%',
  },
});
