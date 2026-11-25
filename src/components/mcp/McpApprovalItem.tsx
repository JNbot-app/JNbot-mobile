import React, { useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import type { McpApprovalRequest } from "../../generated/client-contract/mcp";
import { useStore } from "../../store/store";
import useNow from "../../hooks/useNow";
import { Badge, Button, Card, Txt } from "../ui";
import { NativeIcon } from "../NativeIcon";
import { colors, radii, spacing } from "../../theme/theme";
import { codeTextStyle } from "../pluginEditor/codeTheme";
import { McpProfilePicker } from "./McpProfilePicker";
import { McpCodeSheet, type CodeReview } from "./McpCodeSheet";
import type { ApprovalDecision } from "./types";

const riskColors = (risk: McpApprovalRequest["risk"]) =>
  risk === "high"
    ? { color: colors.danger, bg: colors.dangerSoft }
    : risk === "medium"
      ? { color: colors.warning, bg: colors.warningSoft }
      : { color: colors.info, bg: colors.infoSoft };

function Countdown({ expiresAt }: { expiresAt: number }) {
  const left = Math.max(0, Math.round((expiresAt - useNow(1000)) / 1000));
  return <Txt variant="faint">Expires in {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</Txt>;
}

/** One request an AI client is waiting on: what it wants, the code to review, and approve or deny. */
export function McpApprovalItem({
  approval,
  onDecide,
}: {
  approval: McpApprovalRequest;
  onDecide: (approval: McpApprovalRequest, decision: ApprovalDecision) => Promise<void>;
}) {
  const activeProfileKey = useStore((state) => state.activeProfileKey);
  const [remember, setRemember] = useState(false);
  // A reconnecting client starts from the profiles it already had.
  const [profileKeys, setProfileKeys] = useState<string[]>(() =>
    Array.isArray(approval.arguments.profileKeys)
      ? (approval.arguments.profileKeys as string[])
      : activeProfileKey ? [activeProfileKey] : [],
  );
  const [deciding, setDeciding] = useState<"approve" | "deny">();
  const [showDetails, setShowDetails] = useState(false);
  const [review, setReview] = useState<CodeReview>();

  const risk = riskColors(approval.risk);
  const { code, source: _source, ...params } = approval.arguments;
  const isPairing = approval.tool === "pair_mcp_client";
  const language = approval.arguments.language === "ts" ? "ts" : "js";
  const target = [approval.target?.profileKey, approval.target?.account].filter(Boolean).join(" · ");
  const hasParams = Object.keys(params).length > 0;
  const diff = approval.pluginDiff;

  const decide = async (approved: boolean) => {
    setDeciding(approved ? "approve" : "deny");
    try {
      await onDecide(approval, {
        approved,
        remember: approved && remember,
        profileKeys: isPairing ? profileKeys : undefined,
      });
    } finally {
      setDeciding(undefined);
    }
  };

  return (
    <Card style={[styles.card, { borderLeftColor: risk.color }]}>
      <View style={styles.head}>
        <View style={[styles.icon, { backgroundColor: risk.bg }]}>
          {typeof code === "string"
            ? <NativeIcon sf="chevron.left.forwardslash.chevron.right" material="code" size={20} color={risk.color} />
            : <NativeIcon sf="checkmark.shield" material="verified-user" size={20} color={risk.color} />}
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Txt variant="heading">{approval.summary}</Txt>
          <Txt variant="muted">
            <Txt variant="label">{approval.clientName}</Txt>{" "}
            {isPairing ? "wants to connect to JNbot" : `wants to use ${approval.tool}${target ? ` on ${target}` : ""}`}
          </Txt>
        </View>
      </View>
      <View style={styles.meta}>
        <Badge label={`${approval.risk} risk`} color={risk.color} bg={risk.bg} />
        <Countdown expiresAt={approval.expiresAt} />
      </View>

      {isPairing ? (
        <View style={{ gap: spacing.xs }}>
          <Txt variant="muted">Give this client access to:</Txt>
          <McpProfilePicker value={profileKeys} onChange={setProfileKeys} />
        </View>
      ) : null}

      {typeof code === "string" ? (
        <Button small variant="secondary" title="Review script" onPress={() => setReview({ title: "Script to run", code, language })} />
      ) : null}
      {diff ? (
        <Button
          small
          variant="secondary"
          title={`Review plugin changes${diff.changedLines ? ` (${diff.changedLines.length})` : ""}`}
          onPress={() => setReview(diff.changedLines
            ? { title: "Plugin changes", changedLines: diff.changedLines }
            : { title: "Plugin code", code: diff.after, language })}
        />
      ) : null}

      {hasParams ? (
        <View>
          <Pressable accessibilityRole="button" onPress={() => setShowDetails((open) => !open)} style={styles.detailsToggle}>
            <Txt variant="label">Request details</Txt>
            <NativeIcon sf={showDetails ? "chevron.up" : "chevron.down"} material={showDetails ? "expand-less" : "expand-more"} size={16} color={colors.textMuted} />
          </Pressable>
          {showDetails ? <Text selectable style={styles.details}>{JSON.stringify(params, null, 2)}</Text> : null}
        </View>
      ) : null}

      {!isPairing && !approval.codeHash && !diff ? (
        <View style={styles.remember}>
          <Txt variant="muted" style={{ flex: 1 }}>Don&apos;t ask again for 15 minutes</Txt>
          <Switch value={remember} onValueChange={setRemember} trackColor={{ true: colors.primary, false: colors.surfaceAlt }} />
        </View>
      ) : null}

      <View style={styles.actions}>
        <Button
          title="Deny"
          variant="danger"
          style={{ flex: 1 }}
          loading={deciding === "deny"}
          disabled={deciding === "approve"}
          onPress={() => void decide(false)}
        />
        <Button
          title="Approve"
          style={{ flex: 1 }}
          loading={deciding === "approve"}
          disabled={deciding === "deny" || (isPairing && profileKeys.length === 0)}
          onPress={() => void decide(true)}
        />
      </View>
      <McpCodeSheet review={review} onClose={() => setReview(undefined)} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md, borderLeftWidth: 3 },
  head: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  icon: { width: 40, height: 40, borderRadius: radii.md, borderCurve: "continuous", alignItems: "center", justifyContent: "center" },
  meta: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  detailsToggle: { flexDirection: "row", alignItems: "center", gap: spacing.xs, minHeight: 32 },
  details: { ...codeTextStyle, color: colors.textMuted, padding: spacing.sm, borderRadius: radii.sm, backgroundColor: colors.surfaceAlt },
  remember: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  actions: { flexDirection: "row", gap: spacing.sm, paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSubtle },
});
