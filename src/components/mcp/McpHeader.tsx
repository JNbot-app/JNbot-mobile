import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import type { McpStatus } from "../../generated/client-contract/mcp";
import { BottomSheet } from "../BottomSheet";
import { MenuRow } from "../MenuRow";
import { Button, Card, IconButton, StatusDot, Txt } from "../ui";
import { NativeIcon } from "../NativeIcon";
import { colors, spacing } from "../../theme/theme";
import { useCopy } from "./McpCopyField";

const describe = (status: McpStatus, host: string) => {
  if (!status.enabled) return { color: colors.textFaint, text: "Off" };
  if (status.mode === "remote" && !status.relayConnected) return { color: colors.info, text: "Connecting" };
  return { color: colors.success, text: status.mode === "local" ? `On, ${host} only` : "On" };
};

/** Whether assistants can reach JNbot, with a one-tap fix when they can't. */
export function McpStatusCard({ status, host, busy, onTurnOn }: { status: McpStatus; host: string; busy: boolean; onTurnOn: () => void }) {
  const { color, text } = describe(status, host);
  return (
    <Card style={styles.status}>
      <View style={styles.statusRow}>
        <StatusDot color={color} />
        <Txt variant="heading" style={{ flex: 1 }}>AI access: {text}</Txt>
      </View>
      {!status.enabled ? (
        <>
          <Txt variant="muted">AI access is off, so your assistants can&apos;t reach JNbot.</Txt>
          <Button title="Turn on" loading={busy} onPress={onTurnOn} />
        </>
      ) : null}
    </Card>
  );
}

/** Header overflow: copy or reset the link, restrict to the host, turn AI access on or off. */
export function McpOptions({ status, localOnly, showLocalOnly, host, busy, onToggleEnabled, onToggleLocalOnly, onResetLink }: {
  status: McpStatus;
  localOnly: boolean;
  /** Only a computer can serve apps running on it; a phone always uses the relay. */
  showLocalOnly: boolean;
  host: string;
  busy: boolean;
  onToggleEnabled: (enabled: boolean) => void;
  onToggleLocalOnly: () => void;
  onResetLink: () => void;
}) {
  const [open, setOpen] = useState(false);
  const copy = useCopy();
  const link = status.enabled ? status.remoteEndpoint : undefined;
  const run = (action: () => void) => () => {
    setOpen(false);
    action();
  };
  return (
    <>
      <IconButton accessibilityLabel="AI access options" bg="transparent" disabled={busy} onPress={() => setOpen(true)}>
        <NativeIcon sf="ellipsis.circle" material="more-vert" size={22} color={colors.text} />
      </IconButton>
      <BottomSheet visible={open} onClose={() => setOpen(false)} accessibilityLabel="AI access options">
        <View style={styles.menu}>
          {link ? (
            <>
              <MenuRow sf="link" material="link" title="Copy JNbot link" onPress={run(() => void copy(link, "Link copied"))} />
              <MenuRow sf="arrow.triangle.2.circlepath" material="sync" title="Reset JNbot link" onPress={run(onResetLink)} />
            </>
          ) : null}
          {showLocalOnly ? (
            <MenuRow
              sf={localOnly ? "checkmark.square" : "square"}
              material={localOnly ? "check-box" : "check-box-outline-blank"}
              title={`Only allow apps on ${host}`}
              onPress={run(onToggleLocalOnly)}
            />
          ) : null}
          {status.enabled
            ? <MenuRow sf="power" material="power-settings-new" title="Turn off AI access" danger onPress={run(() => onToggleEnabled(false))} />
            : <MenuRow sf="power" material="power-settings-new" title="Turn on AI access" onPress={run(() => onToggleEnabled(true))} />}
        </View>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  status: { gap: spacing.md },
  statusRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  menu: { paddingHorizontal: spacing.md, paddingBottom: spacing.md },
});
