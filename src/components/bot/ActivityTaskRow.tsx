import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  formatActivityAge,
  formatActivityMs,
  type BotActivityTask,
} from "../../generated/client-contract/botActivity";
import { Txt } from "../ui";
import { colors, radii, spacing } from "../../theme/theme";

type Props = {
  task: BotActivityTask;
  active: boolean;
  /** Still running (started after the last run finished). */
  busy: boolean;
  hostNow: number;
};

function StatusIcon({ task, active }: Pick<Props, "task" | "active">) {
  if (task.error) return <Ionicons name="warning" size={14} color={colors.danger} />;
  if (task.done) return <Ionicons name="checkmark" size={14} color={colors.success} />;
  return (
    <View
      style={[styles.dot, { backgroundColor: active ? colors.primary : colors.textFaint }]}
    />
  );
}

/** One task of the machine; flashes on every run so short tasks stay visible. */
export function ActivityTaskRow({ task, active, busy, hostNow }: Props) {
  const flash = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!task.lastAt || hostNow - task.lastAt > 1000) return;
    flash.setValue(0.2);
    Animated.timing(flash, { toValue: 0, duration: 1000, useNativeDriver: true }).start();
  }, [task.lastAt]);

  const age = hostNow - task.lastAt;
  return (
    <View style={[styles.row, active && { backgroundColor: colors.primarySoft }]}>
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: colors.primary, opacity: flash }]}
      />
      <View style={styles.line}>
        <View style={styles.icon}>
          <StatusIcon task={task} active={active} />
        </View>
        <Txt
          variant={task.runs === 0 || task.done ? "muted" : "body"}
          numberOfLines={1}
          style={[styles.name, active && styles.activeName]}
        >
          {task.name}
        </Txt>
        {task.runs > 0 ? (
          <Txt variant="faint">
            {busy ? formatActivityAge(age) : `${task.runs}× · ${formatActivityMs(task.avgMs)}`}
          </Txt>
        ) : null}
      </View>
      {task.error ? (
        <Txt numberOfLines={2} style={styles.error}>
          {task.error}
          {task.errorAt ? ` (${formatActivityAge(hostNow - task.errorAt)} ago)` : ""}
        </Txt>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    overflow: "hidden",
    borderRadius: radii.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  line: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  icon: { width: 16, alignItems: "center" },
  dot: { width: 7, height: 7, borderRadius: 4 },
  name: { flex: 1 },
  activeName: { fontWeight: "600" },
  error: { color: colors.danger, fontSize: 13, marginLeft: 24 },
});
