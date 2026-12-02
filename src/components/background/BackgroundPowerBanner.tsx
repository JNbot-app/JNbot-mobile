import React, { useCallback, useState } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useBackgroundPowerSetup } from "../../background/BackgroundPowerSetup";
import { getManufacturerPowerGuide } from "../../background/ManufacturerPowerGuide";
import { NativeIcon } from "../NativeIcon";
import { Button, IconButton, Txt } from "../ui";
import { colors, font, radii, spacing } from "../../theme/theme";

type BannerCopy = {
  title: string;
  description: string;
  action: string;
};

function copyForState(
  state: ReturnType<typeof useBackgroundPowerSetup>["state"],
  manufacturer?: string,
): BannerCopy {
  const guide = getManufacturerPowerGuide(manufacturer);
  switch (state) {
    case "needs-standard-exemption":
      return {
        title: "Keep this script running",
        description: "Allow background activity so Android is less likely to pause JNbot when you minimize the app or lock your phone.",
        action: "Allow background",
      };
    case "needs-oem-setup":
      return {
        title: `Finish ${guide.name} background setup`,
        description: guide.instruction,
        action: "Open power settings",
      };
    case "awaiting-oem-confirmation":
      return {
        title: `Finish ${guide.name} background setup`,
        description: `${guide.instruction} Then confirm it here.`,
        action: guide.confirmAction,
      };
    case "error":
      return {
        title: "Background setup needs attention",
        description: "JNbot could not open the device power settings. Try again to keep this script running in the background.",
        action: "Try again",
      };
    case "complete":
      return {
        title: "",
        description: "",
        action: "",
      };
  }
}

export function BackgroundPowerBanner({ style }: { style?: StyleProp<ViewStyle> }) {
  const {
    state,
    visible,
    powerStatus,
    requestBackgroundAccess,
    confirmManufacturerSetup,
    dismissForCurrentRun,
  } = useBackgroundPowerSetup();
  const [expanded, setExpanded] = useState(false);

  const handlePrimaryAction = useCallback(() => {
    if (state === "awaiting-oem-confirmation") {
      void confirmManufacturerSetup();
      return;
    }
    void requestBackgroundAccess();
  }, [confirmManufacturerSetup, requestBackgroundAccess, state]);

  if (!visible) return null;
  const copy = copyForState(state, powerStatus?.manufacturer);

  return (
    <View style={[styles.banner, style]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          accessibilityLabel={`${copy.title}. ${expanded ? "Hide" : "Show"} details`}
          onPress={() => setExpanded((value) => !value)}
          style={({ pressed }) => [styles.summary, pressed && styles.summaryPressed]}
        >
          <NativeIcon sf="exclamationmark.triangle.fill" material="battery-alert" size={18} color={colors.warning} />
          <Txt variant="none" style={styles.title} numberOfLines={2} maxFontSizeMultiplier={1.35}>
            {copy.title}
          </Txt>
          <NativeIcon
            sf={expanded ? "chevron.up" : "chevron.down"}
            material={expanded ? "expand-less" : "expand-more"}
            size={16}
            color={colors.textMuted}
          />
        </Pressable>
        <IconButton
          bg="transparent"
          accessibilityLabel="Hide background setup reminder for this run"
          onPress={() => void dismissForCurrentRun()}
        >
          <NativeIcon sf="xmark" material="close" size={18} color={colors.textMuted} />
        </IconButton>
      </View>
      {expanded ? (
        <View style={styles.details}>
          <Txt variant="muted" maxFontSizeMultiplier={1.35}>
            {copy.description}
          </Txt>
          <View style={styles.actions}>
            <Button
              title={copy.action}
              small
              variant="secondary"
              onPress={handlePrimaryAction}
            />
            {state === "awaiting-oem-confirmation" ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open power settings again"
                onPress={() => void requestBackgroundAccess()}
                style={({ pressed }) => [styles.secondaryAction, pressed && styles.summaryPressed]}
              >
                <Txt variant="label" style={styles.secondaryActionText}>Open settings again</Txt>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    paddingLeft: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.warningSoft,
    borderCurve: "continuous",
  },
  header: { flexDirection: "row", alignItems: "center" },
  summary: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  summaryPressed: { opacity: 0.7 },
  title: { flexShrink: 1, fontSize: font.size.sm, fontWeight: font.weight.semibold, color: colors.text },
  details: { gap: spacing.md, paddingRight: spacing.md, paddingBottom: spacing.md },
  actions: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  secondaryAction: { minHeight: 44, justifyContent: "center" },
  secondaryActionText: { color: colors.textMuted, textDecorationLine: "underline" },
});
