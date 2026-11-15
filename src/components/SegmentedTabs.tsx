import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Txt } from './ui';
import { colors, font, radii } from '../theme/theme';

/** A segmented switch between a few views, e.g. Options | Details. */
export function SegmentedTabs<T extends string>({ tabs, value, onChange }: {
  tabs: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.segmented} accessibilityRole="tablist">
      {tabs.map((tab) => {
        const selected = tab.value === value;
        return (
          <Pressable
            key={tab.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              if (process.env.EXPO_OS === 'ios') void Haptics.selectionAsync();
              onChange(tab.value);
            }}
            style={[styles.segment, selected && styles.segmentSelected]}
          >
            <Txt variant="label" style={[styles.segmentLabel, selected && styles.segmentLabelSelected]}>
              {tab.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  segmented: {
    flexDirection: 'row',
    padding: 3,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderSubtle,
  },
  segment: {
    flex: 1,
    minHeight: process.env.EXPO_OS === 'android' ? 44 : 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radii.sm,
    borderCurve: 'continuous',
  },
  segmentSelected: {
    backgroundColor: colors.surfaceAlt,
  },
  segmentLabel: {
    fontSize: font.size.caption,
    fontWeight: font.weight.medium,
    color: colors.textMuted,
  },
  segmentLabelSelected: {
    color: colors.text,
    fontWeight: font.weight.bold,
  },
});
