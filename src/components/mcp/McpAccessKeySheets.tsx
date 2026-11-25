import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useStore } from "../../store/store";
import { Badge, Button, Txt } from "../ui";
import { colors, font, radii, spacing } from "../../theme/theme";
import { McpSheet } from "./McpSheet";
import { McpProfilePicker } from "./McpProfilePicker";
import { McpCopyField } from "./McpCopyField";
import type { PairingResult } from "./types";

/** Name an app and pick its profiles to create an access key (desktop: McpConnectModal). */
export function McpCreateKeySheet({ visible, busy, onClose, onCreate }: {
  visible: boolean;
  busy: boolean;
  onClose: () => void;
  onCreate: (name: string, profileKeys: string[]) => void;
}) {
  const activeProfileKey = useStore((state) => state.activeProfileKey);
  const [name, setName] = useState("My AI Client");
  const [profileKeys, setProfileKeys] = useState<string[]>([]);
  useEffect(() => {
    if (!visible) return;
    setName("My AI Client");
    setProfileKeys(activeProfileKey ? [activeProfileKey] : []);
  }, [activeProfileKey, visible]);
  const valid = Boolean(name.trim() && profileKeys.length);

  return (
    <McpSheet visible={visible} title="Create access key" onClose={onClose}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Txt variant="muted">For apps that can&apos;t sign in with your JNbot link, such as Cursor or a local MCP client.</Txt>
        <View style={{ gap: spacing.xs }}>
          <Txt variant="label">Client name</Txt>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Claude Desktop"
            placeholderTextColor={colors.textFaint}
            style={styles.input}
            autoFocus
          />
        </View>
        <View style={{ gap: spacing.xs }}>
          <Txt variant="label">Accessible profiles</Txt>
          <McpProfilePicker value={profileKeys} onChange={setProfileKeys} />
        </View>
        <Button title="Create access key" loading={busy} disabled={!valid} onPress={() => onCreate(name.trim(), profileKeys)} />
      </ScrollView>
    </McpSheet>
  );
}

/** The key is shown once, right after it is created or rotated (desktop: McpAccessKeyModal). */
export function McpAccessKeySheet({ result, endpoint, onClose }: {
  result?: PairingResult;
  endpoint?: string;
  onClose: () => void;
}) {
  const url = result?.endpoint ?? endpoint;
  return (
    <McpSheet visible={Boolean(result)} title="Client access key" subtitle={result?.client.name} onClose={onClose}>
      {result ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.notice}>
            <Badge label="Important" color={colors.warning} bg={colors.warningSoft} />
            <Txt variant="muted" style={{ flex: 1 }}>Copy this access key now. It cannot be viewed again.</Txt>
          </View>
          <McpCopyField label="Access key" value={result.token} copiedLabel="Access key copied" />
          {url ? <McpCopyField label="HTTP endpoint" value={url} copiedLabel="Endpoint copied" /> : null}
          <Button title="Done" onPress={onClose} />
        </ScrollView>
      ) : null}
    </McpSheet>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, gap: spacing.lg },
  input: { minHeight: 48, color: colors.text, borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, backgroundColor: colors.surface, paddingHorizontal: spacing.md, fontSize: font.size.base },
  notice: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
});
