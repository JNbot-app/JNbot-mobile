import React from "react";
import { View } from "react-native";
import type { McpApprovalRequest } from "../../generated/client-contract/mcp";
import { SectionHeader } from "../ui";
import { spacing } from "../../theme/theme";
import { McpApprovalItem } from "./McpApprovalItem";
import type { ApprovalDecision } from "./types";

export function McpApprovalQueue({
  approvals,
  onDecide,
}: {
  approvals: McpApprovalRequest[];
  onDecide: (approval: McpApprovalRequest, decision: ApprovalDecision) => Promise<void>;
}) {
  if (approvals.length === 0) return null;
  return (
    <View style={{ gap: spacing.sm }}>
      <SectionHeader title="Waiting for your approval" count={approvals.length} />
      {approvals.map((approval) => (
        <McpApprovalItem key={approval.id} approval={approval} onDecide={onDecide} />
      ))}
    </View>
  );
}
