import React, { useEffect, useMemo, useState } from "react";
import { Alert, RefreshControl, ScrollView, StyleSheet } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { McpApprovalRequest, McpClientGrant } from "../../src/generated/client-contract/mcp";
import { Screen } from "../../src/components/Screen";
import { EmptyState } from "../../src/components/ui";
import { SegmentedTabs } from "../../src/components/SegmentedTabs";
import { SettingsGroup } from "../../src/components/settings/SettingsGroup";
import { useFeedback } from "../../src/components/AppFeedback";
import { useConnection } from "../../src/net/ConnectionProvider";
import type { JNbotClient } from "../../src/client/JNbotClient";
import useMcp, { refreshMcp } from "../../src/hooks/useMcp";
import { McpWelcome } from "../../src/components/mcp/McpWelcome";
import { McpConnect } from "../../src/components/mcp/McpConnect";
import { McpOptions, McpStatusCard } from "../../src/components/mcp/McpHeader";
import { McpApprovalQueue } from "../../src/components/mcp/McpApprovalQueue";
import { McpClientRow } from "../../src/components/mcp/McpClientRow";
import { McpClientSheet } from "../../src/components/mcp/McpClientSheet";
import { McpActivity } from "../../src/components/mcp/McpActivity";
import { McpAccessKeySheet, McpCreateKeySheet } from "../../src/components/mcp/McpAccessKeySheets";
import type { ApprovalDecision, PairingResult } from "../../src/components/mcp/types";
import { spacing } from "../../src/theme/theme";

type Tab = "connections" | "activity";
const errorText = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

/** AI Assistants (MCP): connect Claude or ChatGPT, approve what they ask, see what they did. Mirrors the desktop AI page. */
export default function AiAssistants() {
  const { client, mode } = useConnection();
  const { showMessage } = useFeedback();
  const insets = useSafeAreaInsets();
  const { snapshot, loaded } = useMcp();
  const params = useLocalSearchParams<{ tab?: string }>();

  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [localOnlyMode, setMode] = useState<"local" | "remote">("remote");
  const [activeTab, setActiveTab] = useState<Tab>(params.tab === "activity" ? "activity" : "connections");
  const [createKeyOpen, setCreateKeyOpen] = useState(false);
  const [pairingResult, setPairingResult] = useState<PairingResult>();
  const [selectedId, setSelectedId] = useState<string>();
  /** Ids of the clients that existed when the setup guide opened; undefined while it is closed. */
  const [guideFrom, setGuideFrom] = useState<string[]>();
  /** First run: the welcome preview stays up until "Get started". */
  const [started, setStarted] = useState(false);

  // The phone's own backend can only be reached through the relay.
  const pairedComputer = mode === "remote";
  const host = pairedComputer ? "your computer" : "this phone";

  const statusMode = snapshot.status.mode;
  useEffect(() => {
    if (statusMode !== "off") setMode(statusMode);
  }, [statusMode]);

  // Nothing connected yet: the setup guide is the page.
  const noClients = loaded && snapshot.clients.length === 0;
  useEffect(() => {
    if (noClients) setGuideFrom((current) => current ?? []);
  }, [noClients]);

  const guideClient = guideFrom ? snapshot.clients.find(({ id }) => !guideFrom.includes(id)) : undefined;
  const selectedClient = snapshot.clients.find(({ id }) => id === selectedId);
  const pendingApprovals = useMemo(() => snapshot.approvals.filter(({ status }) => status === "pending"), [snapshot.approvals]);
  const pairings = useMemo(() => pendingApprovals.filter(({ tool }) => tool === "pair_mcp_client"), [pendingApprovals]);

  /** Runs one backend call, reporting failures like the desktop page does. */
  const act = async (action: (jnbot: JNbotClient) => Promise<unknown>, fallback: string, success?: string) => {
    if (!client) return;
    try {
      await action(client);
      if (success) showMessage(success, "success");
    } catch (error) {
      showMessage(errorText(error, fallback), "error");
    }
  };

  const toggleEnabled = async (enabled: boolean, nextMode = localOnlyMode) => {
    setBusy(true);
    await act(async (jnbot) => {
      if (snapshot.status.enabled) await jnbot.mcp("MCP_DISABLE");
      if (enabled) await jnbot.mcp("MCP_ENABLE", { mode: nextMode });
      await refreshMcp(jnbot);
    }, "Could not update AI access");
    setBusy(false);
  };

  const createAccessKey = async (name: string, profileKeys: string[]) => {
    setBusy(true);
    await act(async (jnbot) => {
      const result = await jnbot.mcp<PairingResult>("MCP_PAIR_CLIENT", { name, provider: "custom", profileKeys });
      setCreateKeyOpen(false);
      setPairingResult(result);
      await refreshMcp(jnbot);
    }, "Could not create access key", "AI client connected");
    setBusy(false);
  };

  const updateClient = (target: McpClientGrant, update: Partial<McpClientGrant>) =>
    void act(async (jnbot) => {
      await jnbot.mcp("MCP_UPDATE_CLIENT", { clientId: target.id, update });
      await refreshMcp(jnbot);
    }, "Could not update client");

  const testConnection = (target: McpClientGrant) =>
    void act(async (jnbot) => {
      const result = await jnbot.mcp<{ ok: boolean; message: string }>("MCP_TEST_CLIENT", { clientId: target.id });
      showMessage(result.message, result.ok ? "success" : "error");
    }, "Connection test failed");

  const rotateToken = (target: McpClientGrant) =>
    void act(async (jnbot) => {
      const result = await jnbot.mcp<Omit<PairingResult, "client">>("MCP_ROTATE_TOKEN", { clientId: target.id });
      setSelectedId(undefined);
      setPairingResult({ client: target, ...result });
    }, "Could not rotate access key");

  const removeClient = (target: McpClientGrant) =>
    Alert.alert(`Remove ${target.name}?`, "Its access token will be invalidated immediately.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () =>
          void act(async (jnbot) => {
            await jnbot.mcp("MCP_REMOVE_CLIENT", { clientId: target.id });
            setSelectedId(undefined);
            await refreshMcp(jnbot);
          }, "Could not remove client", "Client removed"),
      },
    ]);

  const decideApproval = async (approval: McpApprovalRequest, { approved, remember, profileKeys }: ApprovalDecision) => {
    await act(async (jnbot) => {
      await jnbot.mcp("MCP_DECIDE_APPROVAL", { approvalId: approval.id, approved, rememberFor15Minutes: remember, profileKeys });
      showMessage(approved ? "Request approved" : "Request denied", approved ? "success" : "info");
      await refreshMcp(jnbot);
    }, "Could not decide approval");
  };

  const clearAudit = () =>
    Alert.alert("Clear AI activity history?", "All past logged events will be cleared.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear",
        style: "destructive",
        onPress: () =>
          void act(async (jnbot) => {
            await jnbot.mcp("MCP_CLEAR_AUDIT");
            await refreshMcp(jnbot);
          }, "Could not clear history", "History cleared"),
      },
    ]);

  const resetLink = () =>
    Alert.alert("Reset your JNbot link?", "The old link stops working. Add the new link to your AI apps again.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reset",
        style: "destructive",
        onPress: () =>
          void act(async (jnbot) => {
            await jnbot.mcp("MCP_RESET_LINK");
            await refreshMcp(jnbot);
          }, "Could not reset link", "New link created"),
      },
    ]);

  const onRefresh = async () => {
    setRefreshing(true);
    await act(refreshMcp, "Could not load AI access status");
    setRefreshing(false);
  };

  const sheets = (
    <>
      <McpCreateKeySheet visible={createKeyOpen} busy={busy} onClose={() => setCreateKeyOpen(false)} onCreate={(name, keys) => void createAccessKey(name, keys)} />
      <McpAccessKeySheet
        result={pairingResult}
        endpoint={snapshot.status.remoteEndpoint ?? snapshot.status.endpoint}
        onClose={() => setPairingResult(undefined)}
      />
    </>
  );

  if (noClients && !started) {
    return (
      <Screen title="AI Assistants" back>
        <McpWelcome onStart={() => setStarted(true)} />
      </Screen>
    );
  }

  const scroll = (children: React.ReactNode) => (
    <ScrollView
      contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + spacing.xl }]}
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />}
    >
      {children}
    </ScrollView>
  );

  if (guideFrom) {
    return (
      <Screen title="Connect an AI assistant" back onBack={() => (noClients ? setStarted(false) : setGuideFrom(undefined))}>
        {scroll(
          <>
            <McpApprovalQueue approvals={pendingApprovals.filter(({ tool }) => tool !== "pair_mcp_client")} onDecide={decideApproval} />
            <McpConnect
              status={snapshot.status}
              pairings={pairings}
              connected={guideClient}
              busy={busy}
              host={host}
              onEnableRemote={() => void toggleEnabled(true, "remote")}
              onDecide={decideApproval}
              onCreateAccessKey={() => setCreateKeyOpen(true)}
              onDone={() => setGuideFrom(undefined)}
            />
          </>,
        )}
        {sheets}
      </Screen>
    );
  }

  const localOnly = localOnlyMode === "local";

  return (
    <Screen
      title="AI Assistants"
      back
      add={{ label: "Connect AI", onPress: () => setGuideFrom(snapshot.clients.map(({ id }) => id)) }}
      right={
        <McpOptions
          status={snapshot.status}
          localOnly={localOnly}
          showLocalOnly={pairedComputer}
          host={host}
          busy={busy || !loaded}
          onToggleEnabled={(enabled) => void toggleEnabled(enabled)}
          onResetLink={resetLink}
          onToggleLocalOnly={() => {
            const next = localOnly ? "remote" : "local";
            if (snapshot.status.enabled) void toggleEnabled(true, next);
            else setMode(next);
          }}
        />
      }
    >
      {scroll(
        <>
          <McpStatusCard status={snapshot.status} host={host} busy={busy || !loaded} onTurnOn={() => void toggleEnabled(true)} />
          <McpApprovalQueue approvals={pendingApprovals} onDecide={decideApproval} />
          <SegmentedTabs
            tabs={[
              { value: "connections", label: `Clients (${snapshot.clients.length})` },
              { value: "activity", label: "Activity" },
            ]}
            value={activeTab}
            onChange={setActiveTab}
          />
          {activeTab === "connections" ? (
            snapshot.clients.length ? (
              <SettingsGroup>
                {snapshot.clients.map((item) => <McpClientRow key={item.id} client={item} onPress={({ id }) => setSelectedId(id)} />)}
              </SettingsGroup>
            ) : (
              <EmptyState compact title="No AI clients yet" />
            )
          ) : (
            <McpActivity snapshot={snapshot} onClearAudit={clearAudit} />
          )}
        </>,
      )}
      <McpClientSheet
        client={selectedClient}
        onClose={() => setSelectedId(undefined)}
        onUpdate={updateClient}
        onTest={testConnection}
        onRotateToken={rotateToken}
        onRemove={removeClient}
      />
      {sheets}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, gap: spacing.lg },
});
