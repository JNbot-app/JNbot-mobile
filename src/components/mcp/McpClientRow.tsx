import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { McpClientGrant } from "../../generated/client-contract/mcp";
import { Badge, Txt } from "../ui";
import { NativeIcon } from "../NativeIcon";
import { colors, radii, spacing } from "../../theme/theme";
import { accessSummary, defaultPermissions, formatTime, permissionRows, profileCount } from "./types";

/** A connected AI client: when it was last active, what it may use, tap to manage. */
export function McpClientRow({ client, onPress }: { client: McpClientGrant; onPress: (client: McpClientGrant) => void }) {
  const permissions = client.mcpPermissions ?? defaultPermissions;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Manage ${client.name}`}
      onPress={() => onPress(client)}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceHover }]}
    >
      <View style={styles.icon}>
        <NativeIcon sf="sparkles" material="auto-awesome" size={20} color={colors.primary} />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <View style={styles.title}>
          <Txt variant="body" numberOfLines={1} style={{ flexShrink: 1 }}>{client.name}</Txt>
          {client.revokedAt ? <Badge label="Revoked" color={colors.danger} bg={colors.dangerSoft} /> : null}
        </View>
        <Txt variant="faint" numberOfLines={1}>{formatTime(client.lastActivityAt)} · {profileCount(client.profileKeys)}</Txt>
        <Txt variant="faint" numberOfLines={1}>{accessSummary(permissionRows.map(({ key }) => permissions[key]))}</Txt>
      </View>
      <NativeIcon sf="chevron.right" material="chevron-right" size={17} color={colors.textFaint} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 64, marginHorizontal: -spacing.lg, marginVertical: -spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  icon: { width: 40, height: 40, borderRadius: radii.md, borderCurve: "continuous", alignItems: "center", justifyContent: "center", backgroundColor: colors.primarySoft },
  title: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
});
