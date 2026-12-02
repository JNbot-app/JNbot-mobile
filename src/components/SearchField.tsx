import React from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, font, radii, spacing } from '../theme/theme';
import { NativeIcon } from './NativeIcon';

const isAndroid = Platform.OS === 'android';

export function SearchField({
  value,
  onChangeText,
  placeholder,
  accessibilityLabel,
  style,
  children,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  /** Trailing actions, e.g. a sort or refresh button. */
  children?: React.ReactNode;
}) {
  return (
    <View style={[styles.field, style]}>
      <NativeIcon sf="magnifyingglass" material="search" size={isAndroid ? 20 : 18} color={colors.textFaint} />
      <TextInput
        accessibilityLabel={accessibilityLabel ?? placeholder}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textFaint}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
        style={styles.input}
      />
      {isAndroid && value.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          hitSlop={8}
          android_ripple={{ color: colors.surfaceHover, borderless: true, radius: 18 }}
          onPress={() => onChangeText('')}
          style={styles.clearBtn}
        >
          <NativeIcon sf="xmark.circle.fill" material="close" size={19} color={colors.textMuted} />
        </Pressable>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    minHeight: isAndroid ? 48 : 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: isAndroid ? spacing.lg : spacing.md,
    backgroundColor: colors.surface,
    borderRadius: isAndroid ? radii.pill : radii.md,
    borderCurve: 'continuous',
  },
  input: { flex: 1, alignSelf: 'stretch', color: colors.text, fontSize: font.size.md },
  clearBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
