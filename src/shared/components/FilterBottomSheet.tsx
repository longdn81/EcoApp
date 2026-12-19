import { useEffect, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import {
  CATEGORY_OPTIONS,
  DIET_OPTIONS,
  type FilterState,
  type SortOption,
} from '@/models/marketplace';

import { AppText } from './AppText';
import { Button } from './Button';
import { DistanceSlider } from './DistanceSlider';

export type { FilterState };

export interface FilterBottomSheetProps {
  readonly visible: boolean;
  readonly filters: FilterState;
  readonly resultCount: number;
  readonly onClose: () => void;
  readonly onReset: () => void;
  readonly onApply: (nextFilters: FilterState) => void;
  readonly onUpdateDistance: (nextDistance: number) => void;
  readonly onToggleCategory: (category: string) => void;
  readonly onToggleDiet: (diet: string) => void;
  readonly onToggleOnlyAvailable?: (next: boolean) => void;
  readonly onChangeSort?: (nextSort: SortOption) => void;
}

const SORT_OPTIONS: { key: SortOption; label: string }[] = [
  { key: 'nearest', label: 'Gần nhất' },
  { key: 'discount', label: 'Giảm nhiều nhất' },
  { key: 'price_asc', label: 'Giá thấp nhất' },
  { key: 'rating', label: 'Đánh giá cao' },
];

export default function FilterBottomSheet({
  visible,
  filters,
  resultCount,
  onClose,
  onReset,
  onApply,
  onUpdateDistance,
  onToggleCategory,
  onToggleDiet,
  onToggleOnlyAvailable,
  onChangeSort,
}: FilterBottomSheetProps) {
  const insets = useSafeAreaInsets();
  const [translateY] = useState(() => new Animated.Value(400));
  const [overlayOpacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(overlayOpacity, {
        toValue: visible ? 1 : 0,
        duration: visible ? 180 : 150,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: visible ? 0 : 400,
        duration: 210,
        useNativeDriver: true,
      }),
    ]).start();
  }, [overlayOpacity, translateY, visible]);

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Animated.View
          style={[styles.backdropFade, { opacity: overlayOpacity }]}
          pointerEvents="none"
        />
      </Pressable>

      <Animated.View
        style={[
          styles.sheet,
          {
            paddingBottom: Math.max(insets.bottom, 16) + spacing.sm,
            transform: [{ translateY }],
          },
        ]}
      >
        <View style={styles.handle} />

        <View style={styles.sheetHeader}>
          <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
            Bộ lọc thông minh
          </AppText>

          <Pressable onPress={onReset} accessibilityRole="button">
            <AppText variant="body" color="primaryDark" weight="600" numberOfLines={1}>
              Đặt lại
            </AppText>
          </Pressable>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.sheetContent}
        >
          <DistanceSlider
            valueKm={filters.distanceKm}
            onChange={onUpdateDistance}
          />

          <View style={styles.filterGroup}>
            <AppText variant="body" color="text" weight="700" numberOfLines={1}>
              Chế độ ăn & Dị ứng
            </AppText>
            <View style={styles.chipWrap}>
              {DIET_OPTIONS.map((option) => {
                const isSelected = filters.diets.includes(option);
                return (
                  <Pressable
                    key={option}
                    onPress={() => onToggleDiet(option)}
                    style={[styles.chip, isSelected && styles.chipSelected]}
                    accessibilityRole="button"
                  >
                    <AppText
                      variant="caption"
                      color={isSelected ? 'white' : 'text'}
                      weight="600"
                      numberOfLines={1}
                    >
                      {option}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.filterGroup}>
            <AppText variant="body" color="text" weight="700" numberOfLines={1}>
              Danh mục thực phẩm
            </AppText>
            <View style={styles.chipWrap}>
              {CATEGORY_OPTIONS.map((option) => {
                const isSelected = filters.categories.includes(option);
                return (
                  <Pressable
                    key={option}
                    onPress={() => onToggleCategory(option)}
                    style={[styles.chip, isSelected && styles.chipSelected]}
                    accessibilityRole="button"
                  >
                    <AppText
                      variant="caption"
                      color={isSelected ? 'white' : 'text'}
                      weight="600"
                      numberOfLines={1}
                    >
                      {option}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {onChangeSort ? (
            <View style={styles.filterGroup}>
              <AppText variant="body" color="text" weight="700" numberOfLines={1}>
                Sắp xếp theo
              </AppText>
              <View style={styles.chipWrap}>
                {SORT_OPTIONS.map((opt) => {
                  const active = filters.sortBy === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => onChangeSort(opt.key)}
                      style={[styles.chip, active && styles.chipSelected]}
                      accessibilityRole="button"
                    >
                      <AppText
                        variant="caption"
                        color={active ? 'white' : 'text'}
                        weight="600"
                        numberOfLines={1}
                      >
                        {opt.label}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {onToggleOnlyAvailable ? (
            <View style={styles.switchRow}>
              <View style={styles.switchLabel}>
                <AppText variant="body" color="text" weight="600">
                  Chỉ hiển thị món còn suất
                </AppText>
                <AppText variant="caption" color="textMuted">
                  Ẩn các ưu đãi đã hết hàng hôm nay
                </AppText>
              </View>
              <Switch
                value={filters.onlyAvailable}
                onValueChange={onToggleOnlyAvailable}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          <Button
            label={`Áp dụng (${resultCount} kết quả)`}
            onPress={() => onApply(filters)}
            style={styles.applyBtn}
          />
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdropFade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '84%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 10,
    paddingHorizontal: spacing.md,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sheetContent: {
    paddingVertical: spacing.md,
    gap: 20,
  },
  filterGroup: {
    gap: 10,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
    gap: 12,
  },
  switchLabel: {
    flex: 1,
    gap: 2,
  },
  footer: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  applyBtn: {
    width: '100%',
  },
});
