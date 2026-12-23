import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { FOOD_ICONS, type FoodIconKey } from '@/constants/foodIcons';
import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';

import { AppText } from './AppText';

interface FoodIconPickerProps {
  value: FoodIconKey;
  onChange: (key: FoodIconKey) => void;
  label?: string;
  compact?: boolean;
}

export function FoodIconPicker({
  value,
  onChange,
  label,
  compact = false,
}: FoodIconPickerProps) {
  const renderChips = () =>
    FOOD_ICONS.map((opt) => {
      const active = value === opt.key;
      return (
        <Pressable
          key={opt.key}
          onPress={() => onChange(opt.key)}
          accessibilityRole="button"
          accessibilityLabel={opt.label}
          style={[
            compact ? styles.chipCompact : styles.chip,
            active && styles.chipActive,
          ]}
        >
          <Text style={compact ? styles.emojiCompact : styles.emoji}>
            {opt.emoji}
          </Text>
          <AppText
            variant="caption"
            color={active ? 'primaryDark' : 'text'}
            weight={active ? '700' : '500'}
            numberOfLines={1}
          >
            {opt.label}
          </AppText>
        </Pressable>
      );
    });

  return (
    <View style={styles.wrapper}>
      {label ? (
        <AppText variant="caption" color="text" weight="600" style={styles.label}>
          {label}
        </AppText>
      ) : null}

      {compact ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.horizontalRow}
        >
          {renderChips()}
        </ScrollView>
      ) : (
        <View style={styles.grid}>{renderChips()}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    gap: spacing.xs,
  },
  label: {
    marginBottom: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  horizontalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
    borderWidth: 1.5,
  },
  emoji: {
    fontSize: 18,
  },
  emojiCompact: {
    fontSize: 15,
  },
});
