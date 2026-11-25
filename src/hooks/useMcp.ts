import { useEffect } from "react";
import { create } from "zustand";
import type { McpActivitySnapshot } from "../generated/client-contract/mcp";
import type { JNbotClient } from "../client/JNbotClient";
import { useConnection } from "../net/ConnectionProvider";
import { selectCanManageAccess, useStore } from "../store/store";

type McpState = { snapshot: McpActivitySnapshot; loaded: boolean };

const emptySnapshot: McpActivitySnapshot = {
  status: { enabled: false, mode: "off", connectedClients: 0 },
  clients: [],
  approvals: [],
  audit: [],
};

const useMcpStore = create<McpState>(() => ({ snapshot: emptySnapshot, loaded: false }));

const set = (snapshot: McpActivitySnapshot) => useMcpStore.setState({ snapshot, loaded: true });

/** Fetches the latest snapshot; rejects when this device may not manage AI access. */
export const refreshMcp = (client: JNbotClient) =>
  client.mcp<McpActivitySnapshot>("MCP_STATUS").then(set);

/** Keeps AI access state live for the current connection. Mounted once, in the app layout. */
export function useMcpSync() {
  const { client, status } = useConnection();
  const allowed = useStore(selectCanManageAccess);
  const live = Boolean(client && allowed && status === "connected");
  useEffect(() => {
    if (!client || !live) {
      useMcpStore.setState({ snapshot: emptySnapshot, loaded: false });
      return undefined;
    }
    const unsubscribe = client.onMcpActivity(set);
    refreshMcp(client).catch(() => useMcpStore.setState({ loaded: true }));
    return unsubscribe;
  }, [client, live]);
}

/** Live AI access (MCP) state: server status, connected clients, approvals and history. */
export default function useMcp(): McpState {
  return useMcpStore();
}

/** Approvals waiting on the user, for badges outside the AI page. */
export const usePendingMcpApprovals = () =>
  useMcpStore((state) => state.snapshot.approvals.filter(({ status }) => status === "pending").length);
