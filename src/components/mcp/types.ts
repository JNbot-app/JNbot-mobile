import type { SFSymbol } from "expo-symbols";
import type { MaterialIcons } from "@expo/vector-icons";
import type { McpClientGrant } from "../../generated/client-contract/mcp";
import { defaultMcpPermissions, type McpPermissions } from "../../generated/client-contract/clientPermissions";

export type PairingResult = {
  client: McpClientGrant;
  token: string;
  endpoint?: string;
  stdio: Record<string, unknown>;
};

export type ApprovalDecision = {
  approved: boolean;
  remember: boolean;
  profileKeys?: string[];
};

export type PermissionKey = "observe" | "control" | "client" | "code" | "plugins" | "profiles";

export type PermissionRow = {
  key: PermissionKey;
  title: string;
  description: string;
  sf: SFSymbol;
  material: keyof typeof MaterialIcons.glyphMap;
};

export const permissionRows: PermissionRow[] = [
  { key: "observe", title: "View bot data", description: "Status, world, inventory and run history", sf: "eye", material: "visibility" },
  { key: "control", title: "Control bots", description: "Move, chat, interact and manage inventory", sf: "bolt", material: "bolt" },
  { key: "client", title: "Control Minecraft client", description: "Move, chat, record and replay in your live Minecraft window", sf: "desktopcomputer", material: "computer" },
  { key: "code", title: "Run code", description: "Execute reviewed JavaScript on an active bot", sf: "chevron.left.forwardslash.chevron.right", material: "code" },
  { key: "plugins", title: "Manage plugins", description: "Install, configure, start and stop plugins", sf: "puzzlepiece.extension", material: "extension" },
  { key: "profiles", title: "Manage profiles", description: "Create and edit profiles, gamemodes, ranks and alts", sf: "person.text.rectangle", material: "badge" },
];

export const defaultPermissions: McpPermissions = { ...defaultMcpPermissions(), enabled: true };

export const formatTime = (timestamp?: number): string => {
  if (!timestamp) return "Never used";
  const elapsed = Math.max(0, Date.now() - timestamp);
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 1) return "Active just now";
  if (minutes < 60) return `Active ${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Active ${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Active yesterday";
  if (days < 7) return `Active ${days}d ago`;
  return `Active ${new Date(timestamp).toLocaleDateString()}`;
};

/** "All profiles" or "2 profiles". */
export const profileCount = (profileKeys: string[]) =>
  profileKeys.includes("*")
    ? "All profiles"
    : `${profileKeys.length} profile${profileKeys.length === 1 ? "" : "s"}`;

/** One-line summary of a client's access, e.g. "Full access" or "4 allowed · 2 ask first". */
export const accessSummary = (policies: string[]): string => {
  const allowed = policies.filter((p) => p === "allow").length;
  const ask = policies.filter((p) => p === "ask").length;
  if (allowed === policies.length) return "Full access";
  if (!allowed && !ask) return "No access";
  return [allowed && `${allowed} allowed`, ask && `${ask} ask first`].filter(Boolean).join(" · ");
};
