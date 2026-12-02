import React from 'react';
import { Platform, Pressable, StyleSheet } from 'react-native';
import { NativeIcon } from './NativeIcon';
import { Txt } from './ui';
import { colors, radii, spacing } from '../theme/theme';

type IconProps = React.ComponentProps<typeof NativeIcon>;
const isAndroid = Platform.OS === 'android';

/** One action in a bottom-sheet menu. */
export function MenuRow({
  sf,
  material,
  title,
  danger,
  onPress,
}: {
  sf: IconProps['sf'];
  material: IconProps['material'];
  title: string;
  danger?: boolean;
  onPress: () => void;
}) {
  const color = danger ? colors.danger : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      android_ripple={{ color: colors.surfaceHover, foreground: true }}
      style={({ pressed }) => [styles.menuRow, !isAndroid && pressed && styles.pressed]}
    >
      <NativeIcon sf={sf} material={material} size={21} color={color} />
      <Txt variant="heading" style={{ color }}>{title}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.7 },
  menuRow: {
    minHeight: isAndroid ? 52 : 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
    overflow: 'hidden',
  },
});
