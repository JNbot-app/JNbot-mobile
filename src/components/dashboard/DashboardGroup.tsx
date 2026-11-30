import React from 'react';
import { Platform, Pressable, StyleSheet, View, type ViewProps } from 'react-native';
import { DisclosureChevron, Txt } from '../ui';
import { colors, font, radii, spacing } from '../../theme/theme';

const isAndroid = Platform.OS === 'android';

/** Inset grouped container for Overview lists. */
export function DashboardGroup({ style, ...rest }: ViewProps) {
  return <View {...rest} style={[styles.group, style]} />;
}

/** Square tile behind a row's leading icon. */
export function DashboardRowIcon({ children, tint = false }: { children: React.ReactNode; tint?: boolean }) {
  return <View style={[styles.icon, tint && styles.iconTint]}>{children}</View>;
}

type DashboardRowProps = {
  leading: React.ReactNode;
  title: string;
  subtitle?: string;
  /** Trailing content; rows that navigate get a disclosure chevron on iOS. */
  trailing?: React.ReactNode;
  chevron?: boolean;
  separator?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
};

export function DashboardRow({
  leading,
  title,
  subtitle,
  trailing,
  chevron = true,
  separator = false,
  disabled,
  onPress,
  onLongPress,
}: DashboardRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      android_ripple={{ color: colors.surfaceHover, foreground: true }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.row, !isAndroid && pressed && styles.rowPressed]}
    >
      {leading}
      <View style={[styles.body, separator && styles.separator]}>
        <View style={styles.copy}>
          <Txt variant="none" style={styles.title} numberOfLines={1}>{title}</Txt>
          {subtitle ? <Txt variant="muted" numberOfLines={1}>{subtitle}</Txt> : null}
        </View>
        {trailing}
        {chevron ? <DisclosureChevron /> : null}
      </View>
    </Pressable>
  );
}

const ICON_SIZE = 40;

const styles = StyleSheet.create({
  group: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingLeft: spacing.md,
    backgroundColor: colors.surface,
  },
  rowPressed: { backgroundColor: colors.surfaceHover },
  // The separator starts at the text, like native inset lists.
  body: {
    flex: 1,
    minWidth: 0,
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingRight: spacing.md,
    paddingVertical: spacing.sm,
  },
  separator: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  copy: { flex: 1, minWidth: 0, gap: 1 },
  title: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  icon: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconTint: { backgroundColor: colors.primarySoft },
});
