import React, { useCallback } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useFeedback } from "../AppFeedback";
import { Button, Txt } from "../ui";
import { NativeIcon } from "../NativeIcon";
import { colors, radii, spacing } from "../../theme/theme";
import { codeTextStyle } from "../pluginEditor/codeTheme";

/** Copies text and confirms with a toast. */
export function useCopy() {
  const { showMessage } = useFeedback();
  return useCallback(async (value: string, label = "Copied") => {
    await Clipboard.setStringAsync(value);
    showMessage(label, "success");
  }, [showMessage]);
}

/** A value to paste somewhere else (link, key, command), shown in full with a copy button. */
export function McpCopyField({ label, value, copiedLabel }: { label?: string; value: string; copiedLabel?: string }) {
  const copy = useCopy();
  return (
    <View style={{ gap: spacing.xs }}>
      {label ? <Txt variant="label">{label}</Txt> : null}
      <View style={styles.field}>
        <Text selectable style={styles.value}>{value}</Text>
        <Button
          small
          title="Copy"
          icon={<NativeIcon sf="doc.on.doc" material="content-copy" size={15} color={colors.primaryOn} />}
          onPress={() => void copy(value, copiedLabel)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.sm, paddingLeft: spacing.md, borderRadius: radii.md, borderCurve: "continuous", backgroundColor: colors.surfaceAlt },
  value: { ...codeTextStyle, flex: 1 },
});
