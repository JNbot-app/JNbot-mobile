import React, { useEffect, useRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Txt } from './ui';
import { colors, font, radii, spacing } from '../theme/theme';

const isAndroid = Platform.OS === 'android';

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

  const segments = tabs.map((tab, index) => {
    const selected = tab.value === value;
    return (
      <Pressable
        key={tab.value}
        accessibilityRole="tab"
        accessibilityState={{ selected }}
        android_ripple={{ color: colors.surfaceHover, foreground: true }}
        onLayout={scrollable ? (event) => {
          offsets.current[tab.value] = event.nativeEvent.layout.x;
          if (selected) reveal();
        } : undefined}
        onPress={() => {
          if (!isAndroid) void Haptics.selectionAsync();
          onChange(tab.value);
        }}
        style={[
          styles.segment,
          scrollable ? styles.segmentFit : styles.segmentFill,
          isAndroid && index > 0 && styles.androidDivider,
          selected && styles.segmentSelected,
        ]}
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
    borderRadius: isAndroid ? radii.pill : radii.md,
    borderCurve: 'continuous',
    borderWidth: isAndroid ? 1 : StyleSheet.hairlineWidth,
    borderColor: isAndroid ? colors.border : colors.borderSubtle,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    padding: isAndroid ? 0 : 3,
  },
  segment: {
    minHeight: isAndroid ? 42 : 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: isAndroid ? 0 : radii.sm,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  androidDivider: {
    borderLeftWidth: 1,
    borderLeftColor: colors.border,
  },
  segmentFill: {
    flex: 1,
  },
  segmentFit: {
    paddingHorizontal: spacing.md,
  },
  segmentSelected: {
    backgroundColor: isAndroid ? colors.primarySoft : colors.surfaceAlt,
  },
  segmentLabel: {
    fontSize: font.size.caption,
    fontWeight: font.weight.medium,
    color: colors.textMuted,
  },
  segmentLabelSelected: {
    color: isAndroid ? colors.primary : colors.text,
    fontWeight: font.weight.bold,
  },
});
