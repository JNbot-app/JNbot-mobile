import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { JNbotClient } from "../../client/JNbotClient";
import type { ActiveBot } from "../../store/types";
import {
  activityWarning,
  BOT_ACTIVITY_EVENT,
  formatActivityAge,
  isTaskBusy,
  type BotActivitySnapshot,
} from "../../generated/client-contract/botActivity";
import useNow from "../../hooks/useNow";
import { Badge, Card, EmptyState, Txt } from "../ui";
import { colors, spacing } from "../../theme/theme";
import { ActivityTaskRow } from "./ActivityTaskRow";

type Activity = BotActivitySnapshot & { offset: number };

// Read at render time: the theme swaps `colors` in place.
const stateBadge = (state: BotActivitySnapshot["state"]) =>
  ({
    running: { label: "Running", color: colors.info, bg: colors.infoSoft },
    paused: { label: "Paused", color: colors.warning, bg: colors.warningSoft },
    finished: { label: "Finished", color: colors.textMuted, bg: colors.surfaceAlt },
  })[state];

/** What the plugin driving this bot is doing, mirroring the desktop Activity section. */
export function BotActivity({ bot, client }: { bot: ActiveBot; client: JNbotClient }) {
  const [activity, setActivity] = useState<Activity | null>(null);
  const now = useNow(1000);

  useEffect(() => {
    setActivity(null);
    return client.subscribeBot(bot, BOT_ACTIVITY_EVENT, (data) => {
      const snapshot = data as BotActivitySnapshot;
      setActivity({ ...snapshot, offset: snapshot.now - Date.now() });
    });
  }, [bot.botId, bot.MESSAGE_ADDRESS, client]);

  if (!activity)
    return (
      <EmptyState
        icon={<Ionicons name="git-network-outline" size={32} color={colors.textMuted} />}
        title="Nothing running"
        subtitle="No activity is running for this bot."
      />
    );

  const hostNow = Math.max(now + activity.offset, activity.now);
  const warning = activityWarning(activity, hostNow);
  const activeTask = activity.tasks[activity.active];

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        {activity.name ? <Txt variant="heading">{activity.name}</Txt> : null}
        <Badge {...stateBadge(activity.state)} />
        <Txt variant="muted">for {formatActivityAge(hostNow - activity.startedAt)}</Txt>
      </View>
      {activity.status && activeTask ? (
        <Txt numberOfLines={2}>
          {activeTask.name}: {activity.status}
        </Txt>
      ) : null}
      {warning ? <Txt style={{ color: colors.warning }}>{warning}</Txt> : null}

      <Txt variant="label">Tasks</Txt>
      <Card style={styles.list}>
        {activity.tasks.map((task, index) => (
          <ActivityTaskRow
            key={index}
            task={task}
            active={index === activity.active && activity.state !== "finished"}
            busy={isTaskBusy(activity, index)}
            hostNow={hostNow}
          />
        ))}
      </Card>

      {activity.recent.length ? (
        <>
          <Txt variant="label">Recent</Txt>
          <View style={styles.trail}>
            {activity.recent.map((step, index) => (
              <Badge
                key={index}
                label={`${activity.tasks[step.task]?.name}${step.count > 1 ? ` ×${step.count}` : ""}`}
                color={index === 0 ? colors.primary : undefined}
                bg={index === 0 ? colors.primarySoft : undefined}
              />
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  list: { padding: spacing.xs },
  trail: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
});
