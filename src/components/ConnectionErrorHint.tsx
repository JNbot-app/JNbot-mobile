import React, { useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { useBackgroundPowerSetup } from "../background/BackgroundPowerSetup";
import {
  type ConnectionErrorExplanation,
  explainConnectionError,
} from "../generated/client-contract/connectionErrors";
import { NativeIcon } from "./NativeIcon";
import { Button, Txt } from "./ui";
import { colors, spacing } from "../theme/theme";

const platform = Platform.OS === "ios" ? "ios" : "android";

export const explainError = (message: string) => explainConnectionError(message, platform);

/** Toggle that reveals {@link ConnectionErrorDetails}. */
export function HowToFixButton({
  open,
  onToggle,
  label = "How to fix",
}: {
  open: boolean;
  onToggle: () => void;
  label?: string;
}) {
  return (
    <Button
      title={open ? "Hide fix" : label}
      small
      variant="secondary"
      icon={<NativeIcon sf="lightbulb" material="lightbulb-outline" size={14} color={colors.info} />}
      onPress={onToggle}
    />
  );
}

/** What the error means and what to try. */
export function ConnectionErrorDetails({ explanation }: { explanation: ConnectionErrorExplanation }) {
  const power = useBackgroundPowerSetup();
  const showPowerAction =
    explanation.backgroundRelated && platform === "android" && power.state !== "complete";

  return (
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
  );
}

/** Plain-language explanation under a log line with a network error code (ENOTFOUND, ECONNRESET, ...). */
export function ConnectionErrorHint({ message }: { message: string }) {
  const [open, setOpen] = useState(false);
  const explanation = explainError(message);
  if (!explanation) return null;
  return (
    <View style={styles.hint}>
      <View style={styles.row}>
        <HowToFixButton
          open={open}
          onToggle={() => setOpen((value) => !value)}
          label={`${explanation.title}: how to fix`}
        />
      </View>
      {open ? <ConnectionErrorDetails explanation={explanation} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hint: { gap: spacing.sm },
  row: { flexDirection: "row" },
  details: { gap: spacing.xs },
  action: { alignSelf: "flex-start", marginTop: spacing.xs },
});
