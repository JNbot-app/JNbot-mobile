import React, { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import type { McpActivitySnapshot, McpAuditEvent } from "../../generated/client-contract/mcp";
import { Badge, Button, EmptyState, StatusDot, Txt } from "../ui";
import { NativeIcon } from "../NativeIcon";
import { PickerField } from "../PickerField";
import { SettingsGroup } from "../settings/SettingsGroup";
import { colors, radii, spacing } from "../../theme/theme";
import { codeTextStyle } from "../pluginEditor/codeTheme";
import { formatTime } from "./types";

const resultColor = (result: McpAuditEvent["result"]) =>
  result === "success" ? colors.success : result === "pending" ? colors.info : colors.danger;

function HistoryRow({ event }: { event: McpAuditEvent }) {
  const [open, setOpen] = useState(false);
  const details = [
    event.clientName,
    event.decision.replace("_", " "),
    event.durationMs !== undefined && `${(event.durationMs / 1000).toFixed(1)}s`,
    formatTime(event.timestamp),
  ].filter(Boolean);
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen((value) => !value)} style={styles.history}>
      <View style={styles.historyHead}>
        <StatusDot color={resultColor(event.result)} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="body" numberOfLines={open ? undefined : 1}>{event.summary ?? event.tool}</Txt>
          <Txt variant="faint" numberOfLines={1}>{details.join(" · ")}</Txt>
        </View>
        <NativeIcon sf={open ? "chevron.up" : "chevron.down"} material={open ? "expand-less" : "expand-more"} size={16} color={colors.textFaint} />
      </View>
      {open ? <Text selectable style={styles.output}>{event.error ?? event.output ?? "No result yet."}</Text> : null}
    </Pressable>
  );
}

/** What AI clients are doing now and did before (desktop: McpActivityTab). */
export function McpActivity({ snapshot, onClearAudit }: { snapshot: McpActivitySnapshot; onClearAudit: () => void }) {
  const operations = snapshot.operations ?? [];
  const audit = snapshot.audit ?? [];
  const [clientFilter, setClientFilter] = useState("");
  const clientNames = [...new Set(audit.map((event) => event.clientName))];
  const history = clientFilter ? audit.filter((event) => event.clientName === clientFilter) : audit;

  return (
    <View style={{ gap: spacing.xl }}>
      <SettingsGroup title="Current operations">
        {operations.length === 0 ? <Txt variant="muted">No active operations</Txt> : null}
        {operations.map((op) => (
          <View key={op.operationId} style={styles.operation}>
            {op.status === "running"
              ? <ActivityIndicator size="small" color={colors.primary} />
              : <StatusDot color={op.status === "succeeded" ? colors.success : colors.textFaint} />}
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt variant="body" numberOfLines={2}>{op.summary}</Txt>
              <Txt variant="faint" numberOfLines={1}>{op.tool} · {formatTime(op.updatedAt)}</Txt>
            </View>
            <Badge label={op.status.replace("_", " ")} />
          </View>
        ))}
      </SettingsGroup>

      <View style={{ gap: spacing.sm }}>
        {clientNames.length > 1 ? (
          <PickerField
            title="Client"
            options={[{ label: "All clients", value: "" }, ...clientNames.map((name) => ({ label: name, value: name }))]}
            value={clientFilter}
            placeholder="All clients"
            onChange={(value) => setClientFilter(String(value ?? ""))}
          />
        ) : null}
        {history.length === 0 ? (
          <EmptyState compact title="No activity yet" subtitle="Everything your AI assistants do shows up here." />
        ) : (
          <SettingsGroup title="Recent history">
            {history.slice(0, 100).map((event) => <HistoryRow key={event.id} event={event} />)}
          </SettingsGroup>
        )}
        {audit.length > 0 ? <Button title="Clear history" variant="ghost" onPress={onClearAudit} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  operation: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  history: { gap: spacing.sm },
  historyHead: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  output: { ...codeTextStyle, color: colors.textMuted, padding: spacing.sm, borderRadius: radii.sm, backgroundColor: colors.surfaceAlt },
});
