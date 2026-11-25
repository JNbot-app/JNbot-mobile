import React, { useState } from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from "react-native";
import type { McpApprovalRequest, McpClientGrant, McpStatus } from "../../generated/client-contract/mcp";
import { Button, Card, Txt } from "../ui";
import { NativeIcon } from "../NativeIcon";
import { SegmentedTabs } from "../SegmentedTabs";
import { colors, font, spacing } from "../../theme/theme";
import { McpApprovalItem } from "./McpApprovalItem";
import { McpCopyField } from "./McpCopyField";
import type { ApprovalDecision } from "./types";

type Provider = "claude" | "chatgpt" | "other";

const PROVIDERS: Array<{ value: Provider; label: string }> = [
  { value: "claude", label: "Claude" },
  { value: "chatgpt", label: "ChatGPT" },
  { value: "other", label: "Other apps" },
];

const SETTINGS: Partial<Record<Provider, { name: string; url: string; page: string }>> = {
  claude: { name: "Claude", url: "https://claude.ai/customize/connectors", page: "Open connectors" },
  chatgpt: { name: "ChatGPT", url: "https://chatgpt.com/plugins", page: "Open plugins" },
};

const ADD_STEP: Record<Provider, string> = {
  claude: "Tap + Add → Add custom connector, name it JNbot and paste the link. Keep the default sign-in and tap Add.",
  chatgpt: "Tap + → Add custom MCP server, name it JNbot, paste the link and choose OAuth. Then tap Create as a plugin.",
  other: "Add it as a remote MCP server. In Claude Code, run:",
};

/** How to start using it once connected, per app. */
const NEXT: Record<Provider, string> = {
  claude: "In a new chat, tap + → Connectors and turn on JNbot.",
  chatgpt: "In a new chat, type @ and pick JNbot.",
  other: "Start a new chat and ask away.",
};

function Waiting({ text }: { text: string }) {
  return (
    <View style={styles.waiting}>
      <ActivityIndicator size="small" color={colors.textMuted} />
      <Txt variant="muted">{text}</Txt>
    </View>
  );
}

function Step({ index, current, title, children }: { index: number; current: number; title: string; children: React.ReactNode }) {
  const done = index < current;
  const active = index === current;
  return (
    <View style={styles.step}>
      <View style={[styles.stepDot, (done || active) && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
        {done
          ? <NativeIcon sf="checkmark" material="check" size={13} color={colors.primaryOn} />
          : <Txt style={[styles.stepNumber, active && { color: colors.primaryOn }]}>{index + 1}</Txt>}
      </View>
      <View style={styles.stepBody}>
        <Txt variant="heading" style={!active && !done ? { color: colors.textMuted } : undefined}>{title}</Txt>
        {children}
      </View>
    </View>
  );
}

/** Pick your AI app, then follow its steps: copy the JNbot link, add it there, approve here. */
export function McpConnect({ status, pairings, connected, busy, host, onEnableRemote, onDecide, onCreateAccessKey, onDone }: {
  status: McpStatus;
  /** Connection requests waiting for approval. */
  pairings: McpApprovalRequest[];
  /** A client that connected while this was open. */
  connected?: McpClientGrant;
  busy: boolean;
  /** Where the JNbot backend runs: "this phone" or "your computer". */
  host: string;
  onEnableRemote: () => void;
  onDecide: (approval: McpApprovalRequest, decision: ApprovalDecision) => Promise<void>;
  onCreateAccessKey: () => void;
  onDone: () => void;
}) {
  const [provider, setProvider] = useState<Provider>("claude");
  const settings = SETTINGS[provider];
  const name = settings?.name ?? "your app";
  const link = status.enabled && status.mode === "remote" ? status.remoteEndpoint : undefined;
  const ready = Boolean(link && status.relayConnected);
  const current = pairings.length ? 2 : ready ? 1 : 0;

  if (connected) {
    return (
      <Card style={styles.result}>
        <NativeIcon sf="checkmark.circle.fill" material="check-circle" size={52} color={colors.success} />
        <Txt variant="heading" style={styles.center}>{connected.name} is connected</Txt>
        <Txt variant="muted" style={styles.center}>{NEXT[provider]}</Txt>
        <Button title="Done" full onPress={onDone} />
      </Card>
    );
  }

  const linkStep = () => {
    if (status.enabled && status.mode === "local") {
      return (
        <>
          <Txt variant="muted">AI access only allows apps on {host} right now.</Txt>
          <Button small variant="secondary" title="Allow apps from anywhere" style={styles.start} loading={busy} onPress={onEnableRemote} />
        </>
      );
    }
    if (!status.enabled) return <Button title="Get my link" loading={busy} onPress={onEnableRemote} />;
    if (!ready) return <Waiting text="Connecting to the JNbot relay…" />;
    return <McpCopyField value={link!} copiedLabel="Link copied" />;
  };

  return (
    <View style={{ gap: spacing.lg }}>
      <SegmentedTabs tabs={PROVIDERS} value={provider} onChange={setProvider} />
      <Card style={{ gap: spacing.lg }}>
        {provider === "chatgpt" ? <Txt variant="muted">Needs a ChatGPT Business or Enterprise plan.</Txt> : null}
        <Step index={0} current={current} title="Copy your JNbot link">{linkStep()}</Step>
        <Step index={1} current={current} title={`Add it to ${name}`}>
          {settings ? (
            <Button
              small
              variant="secondary"
              title={settings.page}
              style={styles.start}
              icon={<NativeIcon sf="arrow.up.right.square" material="open-in-new" size={15} color={colors.text} />}
              onPress={() => void Linking.openURL(settings.url)}
            />
          ) : null}
          <Txt variant="muted">{ADD_STEP[provider]}</Txt>
          {provider === "other" ? (
            <>
              <McpCopyField value={`claude mcp add --transport http jnbot ${link ?? "<link>"}`} />
              <Pressable accessibilityRole="button" onPress={onCreateAccessKey} hitSlop={8} style={styles.start}>
                <Txt variant="label" style={{ color: colors.primary }}>App can&apos;t sign in? Create an access key</Txt>
              </Pressable>
            </>
          ) : null}
        </Step>
        <Step index={2} current={current} title="Approve it here">
          {current === 1 ? <Waiting text={`Waiting for ${name} to connect…`} /> : null}
          {pairings.map((approval) => <McpApprovalItem key={approval.id} approval={approval} onDecide={onDecide} />)}
        </Step>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  waiting: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  step: { flexDirection: "row", gap: spacing.md },
  stepDot: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  stepNumber: { fontSize: font.size.caption, fontWeight: font.weight.bold, color: colors.textMuted },
  stepBody: { flex: 1, minWidth: 0, gap: spacing.sm },
  start: { alignSelf: "flex-start" },
  result: { alignItems: "center", gap: spacing.md, paddingVertical: spacing.xl },
  center: { textAlign: "center" },
});
