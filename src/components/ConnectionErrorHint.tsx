import React, { useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { useBackgroundPowerSetup } from "../background/BackgroundPowerSetup";
import { explainConnectionError } from "../generated/client-contract/connectionErrors";
import { NativeIcon } from "./NativeIcon";
import { Button, Txt } from "./ui";
import { colors, font, radii, spacing } from "../theme/theme";

const platform = Platform.OS === "ios" ? "ios" : "android";

/** Plain-language explanation under a log line with a network error code (ENOTFOUND, ECONNRESET, ...). */
export function ConnectionErrorHint({ message }: { message: string }) {
  const explanation = explainConnectionError(message, platform);
  if (!explanation) return null;
  return <Hint explanation={explanation} />;
}

function Hint({ explanation }: { explanation: NonNullable<ReturnType<typeof explainConnectionError>> }) {
  const [expanded, setExpanded] = useState(false);
  const power = useBackgroundPowerSetup();
  const showPowerAction =
    explanation.backgroundRelated && platform === "android" && power.state !== "complete";

  return (
    <View style={styles.box}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${explanation.title}. ${expanded ? "Hide" : "Show"} what this means`}
        onPress={() => setExpanded((value) => !value)}
        style={({ pressed }) => [styles.header, pressed && styles.pressed]}
      >
        <NativeIcon sf="lightbulb" material="lightbulb-outline" size={16} color={colors.info} />
        <Txt variant="none" style={styles.title} numberOfLines={2}>
          {explanation.title} <Txt variant="faint">({explanation.code})</Txt>
        </Txt>
        <NativeIcon
          sf={expanded ? "chevron.up" : "chevron.down"}
          material={expanded ? "expand-less" : "expand-more"}
          size={16}
          color={colors.textMuted}
        />
      </Pressable>
      {expanded ? (
        <View style={styles.details}>
          <Txt variant="muted">{explanation.summary}</Txt>
          {explanation.steps.map((step) => (
            <Txt key={step} variant="muted">• {step}</Txt>
          ))}
          {showPowerAction ? (
            <Button
              title="Allow background activity"
              small
              variant="secondary"
              onPress={() => void power.requestBackgroundAccess()}
              style={styles.action}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radii.md, backgroundColor: colors.infoSoft, borderCurve: "continuous" },
  header: { minHeight: 40, flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.md },
  pressed: { opacity: 0.7 },
  title: { flex: 1, fontSize: font.size.sm, fontWeight: font.weight.semibold, color: colors.text },
  details: { gap: spacing.xs, paddingHorizontal: spacing.md, paddingBottom: spacing.md },
  action: { alignSelf: "flex-start", marginTop: spacing.xs },
});
