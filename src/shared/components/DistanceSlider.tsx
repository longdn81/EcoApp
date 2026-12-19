import { useRef } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';

import { AppText } from './AppText';

export interface DistanceSliderProps {
  readonly valueKm: number;
  readonly minKm?: number;
  readonly maxKm?: number;
  readonly onChange: (nextKm: number) => void;
}

const PRESET_DISTANCES = [1, 3, 5, 10];

export function DistanceSlider({
  valueKm,
  minKm = 0.5,
  maxKm = 10,
  onChange,
}: DistanceSliderProps) {
  const trackWidthRef = useRef<number>(1);
  const ratio = Math.min(
    Math.max((valueKm - minKm) / Math.max(maxKm - minKm, 0.1), 0),
    1
  );
  const percent = ratio * 100;

  const handleTrackPress = (event: GestureResponderEvent) => {
    const nextRatio = Math.min(
      Math.max(event.nativeEvent.locationX / trackWidthRef.current, 0),
      1
    );
    const raw = minKm + nextRatio * (maxKm - minKm);
    const snapped = Math.round(raw * 2) / 2;
    onChange(Number(snapped.toFixed(1)));
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <AppText variant="body" color="text" weight="700" numberOfLines={1}>
          Bán kính tìm kiếm
        </AppText>
        <View style={styles.valueBadge}>
          <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
            {`${valueKm.toFixed(1)} km`}
          </AppText>
        </View>
      </View>

      <Pressable
        style={styles.trackTouchArea}
        onPress={handleTrackPress}
        onLayout={(event: LayoutChangeEvent) => {
          trackWidthRef.current = Math.max(event.nativeEvent.layout.width, 1);
        }}
        accessibilityRole="adjustable"
        accessibilityLabel="Thanh chọn khoảng cách tìm kiếm"
      >
        <View style={styles.trackBg} />
        <View style={[styles.trackFill, { width: `${percent}%` }]} />
        <View
          style={[
            styles.thumb,
            { left: `${Math.min(Math.max(percent, 2), 96)}%` },
          ]}
        />
      </Pressable>

      <View style={styles.scaleRow}>
        <AppText variant="caption" color="textMuted" numberOfLines={1}>
          {`${minKm} km`}
        </AppText>
        <AppText variant="caption" color="textMuted" numberOfLines={1}>
          {`${maxKm} km`}
        </AppText>
      </View>

      <View style={styles.presetsRow}>
        {PRESET_DISTANCES.map((preset) => {
          const active = Math.abs(valueKm - preset) < 0.05;
          return (
            <Pressable
              key={preset}
              onPress={() => onChange(preset)}
              style={[styles.presetChip, active && styles.presetChipActive]}
              accessibilityRole="button"
            >
              <AppText
                variant="caption"
                color={active ? 'white' : 'text'}
                weight="600"
                numberOfLines={1}
              >
                {`${preset} km`}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  valueBadge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  trackTouchArea: {
    height: 32,
    justifyContent: 'center',
    position: 'relative',
  },
  trackBg: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
  },
  trackFill: {
    position: 'absolute',
    left: 0,
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  thumb: {
    position: 'absolute',
    width: 22,
    height: 22,
    marginLeft: -11,
    borderRadius: 11,
    backgroundColor: colors.surface,
    borderWidth: 3,
    borderColor: colors.primary,
    elevation: 3,
  },
  scaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  presetChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
});
