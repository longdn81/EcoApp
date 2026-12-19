import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import type { PickupSlot } from '@/models/marketplace';

import { AppText } from './AppText';

export interface PickupTimeSlotPickerProps {
  readonly slots: PickupSlot[];
  readonly selectedSlotId: string;
  readonly onSelectSlot: (slotId: string) => void;
}

export function PickupTimeSlotPicker({
  slots,
  selectedSlotId,
  onSelectSlot,
}: PickupTimeSlotPickerProps) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Ionicons name="time-outline" size={18} color={colors.primaryDark} />
          <AppText variant="body" color="text" weight="700" numberOfLines={1}>
            Chọn khung giờ nhận đồ
          </AppText>
        </View>
        <AppText variant="caption" color="textMuted" numberOfLines={1}>
          Hôm nay
        </AppText>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scrollRow}
        contentContainerStyle={styles.scrollContent}
      >
        {slots.map((slot) => {
          const isDisabled = slot.remaining <= 0;
          const isSelected = selectedSlotId === slot.id && !isDisabled;

          return (
            <Pressable
              key={slot.id}
              disabled={isDisabled}
              onPress={() => onSelectSlot(slot.id)}
              style={[
                styles.slotPill,
                isSelected && styles.slotPillSelected,
                isDisabled && styles.slotPillDisabled,
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected, disabled: isDisabled }}
            >
              <AppText
                variant="caption"
                color={isSelected ? 'white' : isDisabled ? 'textMuted' : 'text'}
                weight="700"
                numberOfLines={1}
              >
                {slot.label}
              </AppText>
              <AppText
                variant="caption"
                color={isSelected ? 'white' : isDisabled ? 'error' : 'primaryDark'}
                numberOfLines={1}
              >
                {isDisabled ? 'Hết suất' : `Còn ${slot.remaining} suất`}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  scrollRow: {
    height: 58,
  },
  scrollContent: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingRight: spacing.sm,
  },
  slotPill: {
    height: 52,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    gap: 2,
  },
  slotPillSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  slotPillDisabled: {
    backgroundColor: colors.surfaceMuted,
    opacity: 0.65,
  },
});
