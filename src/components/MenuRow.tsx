import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { NativeIcon } from './NativeIcon';
import { Txt } from './ui';
import { colors, radii, spacing } from '../theme/theme';

type IconProps = React.ComponentProps<typeof NativeIcon>;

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
      style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}
    >
      <NativeIcon sf={sf} material={material} size={21} color={color} />
      <Txt variant="heading" style={{ color }}>{title}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.7 },
  menuRow: {
    minHeight: process.env.EXPO_OS === 'android' ? 52 : 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
  },
});
