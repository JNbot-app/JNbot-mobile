import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { BotStatusBadge } from '../cards';
import { SectionHeader, Txt } from '../ui';
import { MCAvatar } from '../MCAvatar';
import { NativeIcon } from '../NativeIcon';
import { SwipeAction } from '../SwipeAction';
import { BackgroundPowerBanner } from '../background/BackgroundPowerBanner';
import { DashboardGroup, DashboardRow, DashboardRowIcon } from './DashboardGroup';
import { useCommands } from '../../hooks/useCommands';
import { isBotQueued } from '../../features/joinQueue';
import { isBotAssignedToScript } from '../../store/store';
import { colors, font, spacing } from '../../theme/theme';
import type { ActiveBot, ActiveScript } from '../../store/types';

export function ActiveBotsSection({ bots, onSelect }: { bots: ActiveBot[]; onSelect: (bot: ActiveBot) => void }) {
  const router = useRouter();
  const commands = useCommands();

  return (
    <>
      <SectionHeader title="Active bots" />
      <DashboardGroup>
        {bots.map((bot, index) => {
          const connected = bot.status === 'connected';
          return (
            <SwipeAction
              key={bot.botId}
              label="Disconnect"
              sf="power"
              material="power-settings-new"
              enabled={!!commands && connected && bot.origin !== 'minecraft'}
              onPress={() => void commands?.botAction(bot, 'leave')}
            >
              <DashboardRow
                separator={index > 0}
                disabled={!connected}
                leading={<MCAvatar username={bot.username} size={40} />}
                title={bot.username}
                subtitle={[bot.SCRIPT_NAME || bot.script || 'Idle', bot.host].filter(Boolean).join(' · ')}
                trailing={
                  commands && isBotQueued(bot.status) ? (
                    <Pressable
                      accessibilityRole="button"
                      hitSlop={8}
                      onPress={() => void commands.joinBotNow(bot)}
                      style={({ pressed }) => pressed && styles.pressed}
                    >
                      <Txt variant="none" style={styles.link}>Join now</Txt>
                    </Pressable>
                  ) : (
                    <BotStatusBadge bot={bot} dotSize={7} />
                  )
                }
                onPress={() => onSelect(bot)}
                onLongPress={() => connected && router.push(`/(app)/bot/${bot.botId}`)}
              />
            </SwipeAction>
          );
        })}
      </DashboardGroup>
    </>
  );
}

export function RunningScriptsSection({
  scripts,
  bots,
  onSelect,
}: {
  scripts: ActiveScript[];
  bots: ActiveBot[];
  onSelect: (script: ActiveScript) => void;
}) {
  const commands = useCommands();

  return (
    <>
      <SectionHeader title="Running scripts" />
      <DashboardGroup>
        {scripts.map((script, index) => {
          const botCount = bots.filter((bot) => isBotAssignedToScript(bot, script)).length;
          const { progress } = script;
          const pct = progress && progress.total > 0 ? Math.min(1, Math.max(0, progress.current / progress.total)) : null;
          return (
            <SwipeAction
              key={script.instanceId}
              label="Stop"
              sf="stop.fill"
              material="stop"
              enabled={!!commands}
              onPress={() => void commands?.stopScript(script.instanceId)}
            >
              <DashboardRow
                separator={index > 0}
                leading={
                  <DashboardRowIcon tint>
                    <NativeIcon sf="point.3.connected.trianglepath.dotted" material="account-tree" size={20} color={colors.primary} />
                  </DashboardRowIcon>
                }
                title={script.name}
                subtitle={`${botCount} bot${botCount === 1 ? '' : 's'}`}
                trailing={pct !== null ? <Txt variant="none" style={styles.progress}>{Math.round(pct * 100)}%</Txt> : null}
                onPress={() => onSelect(script)}
              />
            </SwipeAction>
          );
        })}
      </DashboardGroup>
      <BackgroundPowerBanner style={styles.banner} />
    </>
  );
}

const styles = StyleSheet.create({
  link: { color: colors.primary, fontSize: font.size.sm, fontWeight: font.weight.semibold },
  pressed: { opacity: 0.6 },
  banner: { marginTop: spacing.sm },
  progress: {
    color: colors.textMuted,
    fontSize: font.size.sm,
    fontWeight: font.weight.semibold,
    fontVariant: ['tabular-nums'],
  },
});
