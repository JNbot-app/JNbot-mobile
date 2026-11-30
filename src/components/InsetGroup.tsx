import React from 'react';
import { Platform, Pressable, StyleSheet, View, type ViewProps } from 'react-native';
import { DisclosureChevron, Txt } from './ui';
import { colors, font, radii, spacing } from '../theme/theme';

const isAndroid = Platform.OS === 'android';

/** Native inset grouped list container. */
export function InsetGroup({ style, ...rest }: ViewProps) {
  return <View {...rest} style={[styles.group, style]} />;
}

/** Square tile behind a row's leading icon. */
export function InsetRowIcon({ children, tint = false }: { children: React.ReactNode; tint?: boolean }) {
  return <View style={[styles.icon, tint && styles.iconTint]}>{children}</View>;
}

type InsetRowProps = {
  leading: React.ReactNode;
  title: string;
  subtitle?: string;
  /** Trailing content; rows that navigate get a disclosure chevron on iOS. */
  trailing?: React.ReactNode;
  chevron?: boolean;
  /** Fade the row while another action blocks it. */
  dimmed?: boolean;
  separator?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  onPress?: () => void;
  onLongPress?: () => void;
};

export function InsetRow({
  leading,
  title,
  subtitle,
  trailing,
  chevron = true,
  dimmed = false,
  separator = false,
  disabled,
  accessibilityLabel,
  onPress,
  onLongPress,
}: InsetRowProps) {
  const content = (
    <>
      {leading}
      <View style={[styles.body, separator && styles.separator]}>
        <View style={styles.copy}>
          <Txt variant="none" style={styles.title} numberOfLines={1}>{title}</Txt>
          {subtitle ? <Txt variant="muted" numberOfLines={1}>{subtitle}</Txt> : null}
        </View>
        {trailing}
        {chevron ? <DisclosureChevron /> : null}
      </View>
    </>
  );

  // Read-only rows get no press feedback.
  if (!onPress && !onLongPress) {
    return (
      <View accessible accessibilityLabel={accessibilityLabel} style={[styles.row, dimmed && styles.rowDisabled]}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      android_ripple={{ color: colors.surfaceHover, foreground: true }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.row, !isAndroid && pressed && styles.rowPressed, dimmed && styles.rowDisabled]}
    >
      {content}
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
  rowDisabled: { opacity: 0.5 },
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
