import React, { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Txt } from './ui';
import { colors, font, radii, spacing } from '../theme/theme';

/**
 * A segmented switch between a few views, e.g. Options | Details.
 * `scrollable` sizes tabs to their labels and scrolls sideways, for many tabs.
 */
export function SegmentedTabs<T extends string>({ tabs, value, onChange, scrollable }: {
  tabs: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  scrollable?: boolean;
}) {
  const scroll = useRef<ScrollView>(null);
  const offsets = useRef<Record<string, number>>({});

  // Keep the selected tab in view, also when it was restored off screen.
  const reveal = () => {
    const x = offsets.current[value];
    if (x !== undefined) scroll.current?.scrollTo({ x: Math.max(0, x - spacing.xl), animated: true });
  };
  useEffect(reveal, [value]);

  const segments = tabs.map((tab) => {
    const selected = tab.value === value;
    return (
      <Pressable
        key={tab.value}
        accessibilityRole="tab"
        accessibilityState={{ selected }}
        onLayout={scrollable ? (event) => {
          offsets.current[tab.value] = event.nativeEvent.layout.x;
          if (selected) reveal();
        } : undefined}
        onPress={() => {
          if (process.env.EXPO_OS === 'ios') void Haptics.selectionAsync();
          onChange(tab.value);
        }}
        style={[styles.segment, scrollable ? styles.segmentFit : styles.segmentFill, selected && styles.segmentSelected]}
      >
        <Txt variant="label" numberOfLines={1} style={[styles.segmentLabel, selected && styles.segmentLabelSelected]}>
          {tab.label}
        </Txt>
      </Pressable>
    );
  });

  if (!scrollable) {
    return (
      <View style={[styles.segmented, styles.row]} accessibilityRole="tablist">
        {segments}
      </View>
    );
  }
  return (
    <ScrollView
      ref={scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.segmented}
      contentContainerStyle={styles.row}
      accessibilityRole="tablist"
    >
      {segments}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  segmented: {
    flexGrow: 0,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderSubtle,
  },
  row: {
    flexDirection: 'row',
    padding: 3,
  },
  segment: {
    minHeight: process.env.EXPO_OS === 'android' ? 44 : 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radii.sm,
    borderCurve: 'continuous',
  },
  segmentFill: {
    flex: 1,
  },
  segmentFit: {
    paddingHorizontal: spacing.md,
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
