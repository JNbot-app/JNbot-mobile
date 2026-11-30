import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '../../../src/components/Screen';
import { EmptyState, SectionHeader } from '../../../src/components/ui';
import {
  selectCanUseAccounts,
  selectCanUseActiveBots,
  selectCanUseScripts,
  useStore,
} from '../../../src/store/store';
import { useConnection } from '../../../src/net/ConnectionProvider';
import { colors, FAB_SIZE, spacing } from '../../../src/theme/theme';
import { NativeIcon } from '../../../src/components/NativeIcon';
import { ActiveScriptDrawer } from '../../../src/components/dashboard/ActiveScriptDrawer';
import { ActiveBotDrawer } from '../../../src/components/dashboard/ActiveBotDrawer';
import { AdFreeOfferCard } from '../../../src/components/dashboard/AdFreeOfferCard';
import { getNextReminderInfo } from '../../../src/features/dashboardStats';
import { DashboardScripts } from '../../../src/components/dashboard/DashboardScripts';
import { DashboardExtension } from '../../../src/components/dashboard/DashboardExtension';
import { DashboardGroup } from '../../../src/components/dashboard/DashboardGroup';
import { DashboardStatus, type DashboardStatusItem } from '../../../src/components/dashboard/DashboardStatus';
import { ActiveBotsSection, RunningScriptsSection } from '../../../src/components/dashboard/DashboardLiveWork';
import { DashboardTools } from '../../../src/components/dashboard/DashboardTools';
import { GettingStartedCard } from '../../../src/components/dashboard/GettingStartedCard';
import { ActivityCard } from '../../../src/components/dashboard/ActivityCard';
import { useGettingStarted } from '../../../src/features/onboarding/gettingStarted';
import type { ActiveBot, ActiveScript } from '../../../src/store/types';

const LIVE_STATUSES = ['connected', 'joining', 'queued', 'queue'];

export default function Dashboard() {
  const router = useRouter();
  const { selectProfile, mode, status } = useConnection();
  const profile = useStore((state) => state.profiles.find((item) => item.id === state.activeProfileKey));
  const activeProfileKey = useStore((state) => state.activeProfileKey);
  const activeBots = useStore((state) => state.activeBots);
  const scripts = Object.values(useStore((state) => state.activeScripts));
  const stats = useStore((state) => state.stats);
  const reminders = useStore((state) => state.settings.reminders);
  const profileReady = useStore((state) => state.profileReady);
  const canUseBots = useStore(selectCanUseActiveBots);
  const canUseScripts = useStore(selectCanUseScripts);
  const canUseAccounts = useStore(selectCanUseAccounts);
  const canJoinBot = canUseBots && canUseScripts && canUseAccounts;
  const accountCount = useStore((state) => state.alts.length);
  const liveBots = useMemo(() => activeBots.filter((bot) => LIVE_STATUSES.includes(bot.status)), [activeBots]);
  const guide = useGettingStarted(mode === 'local' && profileReady, {
    accounts: accountCount,
    botsJoined: stats.botsJoined,
    scriptsStarted: stats.scriptsStarted,
    liveBots: liveBots.length,
    runningScripts: scripts.length,
  });

  const [now, setNow] = useState(Date.now());
  const [selectedScript, setSelectedScript] = useState<ActiveScript | null>(null);
  const [selectedBot, setSelectedBot] = useState<ActiveBot | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const nextReminder = useMemo(() => getNextReminderInfo(reminders, now), [reminders, now]);

  const refresh = useCallback(() => {
    if (activeProfileKey) void selectProfile(activeProfileKey);
  }, [activeProfileKey, selectProfile]);

  const statusDotColor =
    status === 'connected'
      ? colors.online
      : status === 'error'
        ? colors.danger
        : status === 'disconnected' || status === 'idle'
          ? colors.offline
          : colors.warning;

  const modeLabel = mode === 'local' ? 'On device' : 'Remote';
  const headerSubtitle = profileReady
    ? `${profile?.shortName ?? profile?.name ?? 'Select profile'} · ${modeLabel}`
    : 'Loading profile…';

  const hasLiveBots = canUseBots && liveBots.length > 0;
  const hasLiveScripts = canUseScripts && scripts.length > 0;
  const openJoin = () => router.push({ pathname: '/(app)/bots', params: { join: '1' } });

  const statusItems: DashboardStatusItem[] = [];
  if (canUseBots) {
    statusItems.push({
      key: 'bots',
      label: 'Bots online',
      value: String(liveBots.length),
      liveColor: liveBots.length > 0 ? colors.online : undefined,
      onPress: () => router.push('/(app)/(tabs)/bots'),
    });
  }
  if (canUseScripts) {
    statusItems.push({
      key: 'scripts',
      label: 'Scripts running',
      value: String(scripts.length),
      liveColor: scripts.length > 0 ? colors.primary : undefined,
      onPress: () => router.push('/(app)/(tabs)/automation'),
    });
  }
  statusItems.push({
    key: 'cooldown',
    label: 'Next cooldown',
    value: nextReminder.label,
    liveColor: nextReminder.ready ? colors.success : undefined,
    onPress: () => router.push({ pathname: '/(app)/(tabs)/automation', params: { section: 'cooldowns' } }),
  });

  return (
    <Screen
      tabBar
      title="Overview"
      subtitle={headerSubtitle}
      subtitleDotColor={statusDotColor}
      onSubtitlePress={() => router.push('/(app)/profiles')}
      showNotifications
      add={canJoinBot && profileReady ? { label: 'Join bot', onPress: openJoin } : undefined}
    >
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={!profileReady && !!activeProfileKey}
            onRefresh={refresh}
            tintColor={colors.primary}
          />
        }
      >
        {guide.visible ? (
          <GettingStartedCard steps={guide.steps} onDismiss={guide.dismiss} />
        ) : (
          <DashboardStatus items={statusItems} />
        )}

        {hasLiveBots ? <ActiveBotsSection bots={liveBots} onSelect={setSelectedBot} /> : null}

        {hasLiveScripts ? (
          <RunningScriptsSection scripts={scripts} bots={activeBots} onSelect={setSelectedScript} />
        ) : null}

        {!hasLiveBots && !hasLiveScripts && (canUseBots || canUseScripts) ? (
          <>
            <SectionHeader title="Live activity" />
            <DashboardGroup>
              <EmptyState
                compact
                icon={<NativeIcon sf="cpu" material="smart-toy" size={26} color={colors.textFaint} />}
                title="Nothing running"
                subtitle="Active bots and running scripts will show up here."
                actionLabel={canJoinBot && profileReady ? 'Join a bot' : undefined}
                onAction={canJoinBot && profileReady ? openJoin : undefined}
              />
            </DashboardGroup>
          </>
        ) : null}

        {canUseScripts ? <DashboardScripts /> : null}

        {!guide.visible ? <ActivityCard weeks={stats.weeks} /> : null}

        <DashboardTools />

        {!guide.visible ? <AdFreeOfferCard /> : null}

        <DashboardExtension />
      </ScrollView>

      <ActiveScriptDrawer
        script={selectedScript}
        visible={!!selectedScript}
        onClose={() => setSelectedScript(null)}
        onSelectBot={(bot) => {
          setSelectedScript(null);
          setSelectedBot(bot);
        }}
      />
      <ActiveBotDrawer
        bot={selectedBot}
        visible={!!selectedBot}
        onClose={() => setSelectedBot(null)}
        onOpenScript={(script) => {
          setSelectedBot(null);
          setSelectedScript(script);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    // Android keeps the last rows clear of the Join bot FAB.
    paddingBottom: Platform.OS === 'android' ? FAB_SIZE + spacing.xxxl : spacing.xxxl,
  },
});
