import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import type { McpClientGrant } from "../../generated/client-contract/mcp";
import { Txt } from "../ui";
import { McpSheet } from "./McpSheet";
import { NativeIcon } from "../NativeIcon";
import { MenuRow } from "../MenuRow";
import { SegmentedTabs } from "../SegmentedTabs";
import { SettingsGroup } from "../settings/SettingsGroup";
import { colors, radii, spacing } from "../../theme/theme";
import { McpProfilePicker } from "./McpProfilePicker";
import { defaultPermissions, formatTime, permissionRows } from "./types";

type Policy = "deny" | "ask" | "allow";
const POLICIES: Array<{ value: Policy; label: string }> = [
  { value: "deny", label: "Blocked" },
  { value: "ask", label: "Ask me" },
  { value: "allow", label: "Allowed" },
];

export type McpClientActions = {
  onUpdate: (client: McpClientGrant, update: Partial<McpClientGrant>) => void;
  onTest: (client: McpClientGrant) => void;
  onRotateToken: (client: McpClientGrant) => void;
  onRemove: (client: McpClientGrant) => void;
};

/** What one AI client may see and do, plus its connection tools. Mirrors the desktop access panel. */
export function McpClientSheet({ client, onClose, onUpdate, onTest, onRotateToken, onRemove }: McpClientActions & {
  client?: McpClientGrant;
  onClose: () => void;
}) {
  const permissions = client?.mcpPermissions ?? defaultPermissions;
  return (
    <McpSheet visible={Boolean(client)} title={client?.name} subtitle={formatTime(client?.lastActivityAt)} onClose={onClose}>
        {client ? (
          <ScrollView contentContainerStyle={styles.scroll}>
            <SettingsGroup title="Profiles" footer="Which profiles this client can see and use">
              <McpProfilePicker value={client.profileKeys} onChange={(profileKeys) => onUpdate(client, { profileKeys })} />
            </SettingsGroup>
            <SettingsGroup title="Permissions" footer={"“Ask me” sends each request to you for approval first"}>
              {permissionRows.map((row) => (
                <View key={row.key} style={{ gap: spacing.sm }}>
                  <View style={styles.permission}>
                    <View style={styles.permissionIcon}>
                      <NativeIcon sf={row.sf} material={row.material} size={17} color={colors.textMuted} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Txt variant="body">{row.title}</Txt>
                      <Txt variant="faint">{row.description}</Txt>
                    </View>
                  </View>
                  <SegmentedTabs
                    tabs={row.key === "observe" ? POLICIES.filter(({ value }) => value !== "ask") : POLICIES}
                    value={permissions[row.key]}
                    onChange={(value) => onUpdate(client, { mcpPermissions: { ...permissions, [row.key]: value } })}
                  />
                </View>
              ))}
            </SettingsGroup>
            <View>
              <MenuRow sf="arrow.clockwise" material="refresh" title="Test connection" onPress={() => onTest(client)} />
              <MenuRow sf="key" material="vpn-key" title="New access key" onPress={() => onRotateToken(client)} />
              <MenuRow sf="trash" material="delete-outline" title="Remove client" danger onPress={() => onRemove(client)} />
            </View>
          </ScrollView>
        ) : null}
    </McpSheet>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, gap: spacing.xl },
  permission: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  permissionIcon: { width: 32, height: 32, borderRadius: radii.sm, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceAlt },
});
