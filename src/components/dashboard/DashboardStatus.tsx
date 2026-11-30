import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { StatusDot, Txt } from '../ui';
import { colors, font, radii, spacing } from '../../theme/theme';

const isAndroid = Platform.OS === 'android';

export type DashboardStatusItem = {
  key: string;
  label: string;
  value: string;
  /** Dot color when the metric is live; omitted while idle. */
  liveColor?: string;
  /** Cells without a destination are plain read-outs. */
  onPress?: () => void;
};

/** One segmented group of at-a-glance numbers under the Overview title. */
export function DashboardStatus({ items }: { items: DashboardStatusItem[] }) {
  return (
    <View style={styles.group}>
      {items.map((item, index) => (
        <React.Fragment key={item.key}>
          {index > 0 ? <View style={styles.divider} /> : null}
          <Pressable
            accessibilityRole={item.onPress ? 'button' : 'text'}
            disabled={!item.onPress}
            accessibilityLabel={`${item.label}: ${item.value}`}
            android_ripple={{ color: colors.surfaceHover, foreground: true }}
            onPress={() => {
              if (!isAndroid) void Haptics.selectionAsync().catch(() => {});
              item.onPress?.();
            }}
            style={({ pressed }) => [styles.cell, !isAndroid && pressed && styles.cellPressed]}
          >
            <Txt variant="none" style={styles.value} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
              {item.value}
            </Txt>
            <View style={styles.labelRow}>
              {item.liveColor ? <StatusDot color={item.liveColor} size={6} /> : null}
              <Txt variant="none" style={styles.label} numberOfLines={1}>
                {item.label}
              </Txt>
            </View>
          </Pressable>
        </React.Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  cell: {
    flex: 1,
    minWidth: 0,
    minHeight: 72,
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  cellPressed: { backgroundColor: colors.surfaceHover },
  divider: {
    width: StyleSheet.hairlineWidth,
    marginVertical: spacing.md,
    backgroundColor: colors.border,
  },
  value: {
    color: colors.text,
    fontSize: font.size.xl,
    fontWeight: font.weight.bold,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  label: {
    flexShrink: 1,
    color: colors.textMuted,
    fontSize: font.size.caption,
    fontWeight: font.weight.medium,
  },
});
