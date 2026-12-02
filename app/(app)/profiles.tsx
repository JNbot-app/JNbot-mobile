import React, { useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '../../src/components/Screen';
import { Button, EmptyState, Txt } from '../../src/components/ui';
import { CreateProfileView } from '../../src/features/profiles/CreateProfileView';
import { ImportDesktopView } from '../../src/features/profiles/ImportDesktopView';
import { MarketplaceProfileList } from '../../src/features/profiles/MarketplaceProfileList';
import { OnboardingFlow } from '../../src/features/onboarding/OnboardingFlow';
import { useSafeBack } from '../../src/hooks/useSafeBack';
import { useConnection } from '../../src/net/ConnectionProvider';
import type { ProfileMeta } from '../../src/runtime/types';
import type { MarketEntry } from '../../src/generated/client-contract/share';
import { selectCanManageProfiles, useStore } from '../../src/store/store';
import { colors, radii, spacing } from '../../src/theme/theme';
import { NativeIcon } from '../../src/components/NativeIcon';
import { SegmentedTabs } from '../../src/components/SegmentedTabs';
import { InsetGroup, InsetRow, InsetRowIcon } from '../../src/components/InsetGroup';
import { ProfileIcon } from '../../src/components/ProfileIcon';
import { useMarketProfiles, useOpenShareLink } from '../../src/features/shares';

type Tab = 'profiles' | 'marketplace';

const TABS: { value: Tab; label: string }[] = [
  { value: 'profiles', label: 'Profiles' },
  { value: 'marketplace', label: 'Marketplace' },
];

export default function Profiles() {
  const router = useRouter();
  const goBack = useSafeBack();
  const openShareLink = useOpenShareLink();
  const {
    createProfile,
    selectProfile,
    installMarketplaceProfile,
    switchToPhone,
    deleteProfile,
    mode,
    status,
  } = useConnection();
  const profiles = useStore((state) => state.profiles);
  const active = useStore((state) => state.activeProfileKey);
  const summaries = useStore((state) => state.runtimeSummaries);
  const alts = useStore((state) => state.alts);
  const canManageProfiles = useStore(selectCanManageProfiles);
  const localMode = mode === 'local';
  const canAddProfile = localMode || canManageProfiles;
  const [tab, setTab] = useState<Tab>(profiles.length ? 'profiles' : 'marketplace');
  const [switching, setSwitching] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const needsSelection = !active;
  // Only a loaded, empty phone catalog is a first run: while the runtime (re)starts the
  // list is briefly empty too. Latched so the flow keeps going after it adds a profile.
  const firstRun = localMode && status === 'connected' && profiles.length === 0;
  const [onboarding, setOnboarding] = useState(firstRun);
  if (firstRun && !onboarding) setOnboarding(true);
  const runtimeDescription = mode === 'remote'
    ? needsSelection ? 'Pick a profile from your paired desktop.' : 'Profiles on your paired desktop.'
    : needsSelection ? 'Choose a ready-made server or add your own.' : 'Profiles stored on this phone.';
  // The active profile leads the list, like a selected option.
  const orderedProfiles = [
    ...profiles.filter((profile) => profile.id === active),
    ...profiles.filter((profile) => profile.id !== active),
  ];
  const { profiles: availableMarketplace } = useMarketProfiles();

  const close = () => {
    if (!needsSelection) goBack();
  };

  const choose = async (id: string) => {
    if (id === active) {
      router.replace('/(app)/dashboard');
      return;
    }

    setSwitching(id);
    setError(null);
    try {
      await selectProfile(id);
      router.replace('/(app)/dashboard');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to select this profile.');
    } finally {
      setSwitching(null);
    }
  };

  const install = async (entry: MarketEntry) => {
    if (!entry.publisher.official || !entry.canInstall) {
      router.push({ pathname: '/(app)/share/[id]', params: { id: entry.id } });
      return;
    }
    setSwitching(`marketplace:${entry.id}`);
    setError(null);
    try {
      await installMarketplaceProfile(entry.id);
      router.replace('/(app)/dashboard');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to add this profile.');
    } finally {
      setSwitching(null);
    }
  };

  const browsePhoneProfiles = async () => {
    setSwitching('phone');
    setError(null);
    try {
      await switchToPhone();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to start JNbot on this phone.');
    } finally {
      setSwitching(null);
    }
  };

  const beginCreate = async () => {
    setSwitching('create');
    setError(null);
    try {
      if (mode === 'remote') await switchToPhone();
      setShowCreate(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to start profile creation.');
    } finally {
      setSwitching(null);
    }
  };

  const removeProfile = async (id: string) => {
    const operation = `remove:${id}`;
    setSwitching(operation);
    setError(null);
    try {
      await deleteProfile(id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to remove this profile.');
    } finally {
      setSwitching(null);
    }
  };

  /** The row's "…" menu on this phone: share, and remove for inactive profiles. */
  const profileMenu = (id: string, profileName: string) => {
    Alert.alert(profileName, undefined, [
      { text: 'Share link', onPress: () => openShareLink({ kind: 'profile', ref: id, title: profileName }) },
      ...(id === active
        ? []
        : [{ text: 'Remove', style: 'destructive' as const, onPress: () => confirmRemove(id, profileName) }]),
      { text: 'Cancel', style: 'cancel' as const },
    ]);
  };

  const confirmRemove = (id: string, profileName: string) => {
    Alert.alert(
      `Remove ${profileName}?`,
      'This removes the profile from this phone. Marketplace profiles can be added again later.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => void removeProfile(id),
        },
      ],
    );
  };

  if (onboarding) return <OnboardingFlow />;

  if (showCreate) {
    return (
      <CreateProfileView
        createProfile={createProfile}
        onBack={() => setShowCreate(false)}
        onCreated={() => router.replace('/(app)/dashboard')}
      />
    );
  }

  if (showImport) {
    return (
      <ImportDesktopView
        onBack={() => setShowImport(false)}
        onImported={() => router.replace('/(app)/dashboard')}
      />
    );
  }

  return (
    <Screen
      back={!needsSelection}
      onBack={close}
      menu={false}
      title="Profiles"
      subtitle={runtimeDescription}
    >
      {canAddProfile ? (
        <View style={styles.tabsWrap}>
          <SegmentedTabs tabs={TABS} value={tab} onChange={setTab} />
        </View>
      ) : null}

      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
        {tab === 'profiles' ? (
          <>
            <View style={styles.section}>
              <Txt variant="label" style={styles.sectionTitle}>Your profiles</Txt>
              {orderedProfiles.length ? (
                <InsetGroup>
                  {orderedProfiles.map((profile, index) => (
                    <ProfileRow
                      key={profile.id}
                      profile={profile}
                      current={profile.id === active}
                      detail={profileDetail(summaries[profile.id], profile.id === active ? alts.length : 0)}
                      busy={switching === profile.id}
                      disabled={Boolean(switching) && switching !== profile.id}
                      separator={index > 0}
                      onPress={() => void choose(profile.id)}
                      onMore={localMode ? () => profileMenu(profile.id, profile.name) : undefined}
                    />
                  ))}
                </InsetGroup>
              ) : (
                <InsetGroup>
                  <EmptyState
                    compact
                    icon={<NativeIcon sf="square.stack.3d.up" material="layers" size={26} color={colors.textFaint} />}
                    title="No profiles yet"
                    subtitle="Create a profile or add one from the marketplace."
                  />
                </InsetGroup>
              )}
            </View>

            <View style={styles.section}>
              <Txt variant="label" style={styles.sectionTitle}>Add a profile</Txt>
              <InsetGroup>
                {canAddProfile ? (
                  <>
                    <ActionRow
                      sf="plus"
                      material="add"
                      title="Create profile"
                      subtitle="Set up a Minecraft server manually"
                      disabled={Boolean(switching)}
                      loading={switching === 'create'}
                      onPress={() => void beginCreate()}
                    />
                    <ActionRow
                      sf="desktopcomputer"
                      material="computer"
                      title="Import from desktop"
                      subtitle="Restore full instance via cloud or backup file"
                      separator
                      onPress={() => setShowImport(true)}
                    />
                  </>
                ) : null}
                <ActionRow
                  sf="qrcode.viewfinder"
                  material="qr-code-scanner"
                  title="Connect to remote instance"
                  subtitle="Pair with JNbot Desktop via QR code"
                  separator={canAddProfile}
                  onPress={() => router.push('/scan')}
                />
                {!localMode ? (
                  <ActionRow
                    sf="iphone"
                    material="smartphone"
                    title="Switch to this phone"
                    subtitle="Run JNbot locally on this device"
                    separator
                    disabled={Boolean(switching)}
                    loading={switching === 'phone'}
                    onPress={() => void browsePhoneProfiles()}
                  />
                ) : null}
              </InsetGroup>
            </View>
          </>
        ) : (
          <MarketplaceContent
            localMode={localMode}
            profiles={availableMarketplace}
            switching={switching}
            onInstall={(entry) => void install(entry)}
            onUsePhone={() => void browsePhoneProfiles()}
          />
        )}

        {error ? (
          <View accessibilityRole="alert" style={styles.error}>
            <NativeIcon sf="exclamationmark.circle.fill" material="error" size={18} color={colors.danger} />
            <Txt variant="muted" style={styles.errorText}>{error}</Txt>
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

function countLabel(count: number, singular: string) {
  return `${count} ${singular}${count === 1 ? '' : 's'}`;
}

/** Lists only non-zero counts so idle profiles don't repeat "0 bots · 0 scripts". */
function profileDetail(summary: { bots?: number; scripts?: number } | undefined, accounts = 0) {
  const parts = [
    [summary?.bots ?? 0, 'bot'],
    [summary?.scripts ?? 0, 'script'],
    [accounts, 'account'],
  ] as const;
  return parts.filter(([count]) => count > 0).map(([count, noun]) => countLabel(count, noun)).join(' · ');
}

const ROW_ACCESSORY = Platform.OS === 'android' ? 48 : 44;

function ProfileRow({
  profile,
  current,
  detail,
  busy,
  disabled,
  separator,
  onPress,
  onMore,
}: {
  profile: ProfileMeta;
  current: boolean;
  detail: string;
  busy: boolean;
  disabled: boolean;
  separator: boolean;
  onPress: () => void;
  onMore?: () => void;
}) {
  return (
    <InsetRow
      separator={separator}
      chevron={false}
      disabled={disabled || busy}
      dimmed={disabled}
      accessibilityLabel={current ? `${profile.name}, current profile. Open overview` : `Use ${profile.name}`}
      leading={<ProfileIcon uri={profile.icon} color={profile.color} size={40} />}
      title={profile.name}
      subtitle={current ? ['Current', detail].filter(Boolean).join(' · ') : detail || undefined}
      trailing={
        <>
          {busy ? <ActivityIndicator color={colors.primary} size="small" /> : null}
          {current && !busy ? <NativeIcon sf="checkmark" material="check" size={20} color={colors.primary} /> : null}
          {onMore ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`More options for ${profile.name}`}
              disabled={disabled || busy}
              android_ripple={{ color: colors.surfaceHover, borderless: true, radius: ROW_ACCESSORY / 2 }}
              onPress={onMore}
              style={({ pressed }) => [styles.more, Platform.OS !== 'android' && pressed && styles.morePressed]}
            >
              <NativeIcon sf="ellipsis" material="more-vert" size={20} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </>
      }
      onPress={onPress}
    />
  );
}

function MarketplaceContent({
  localMode,
  profiles,
  switching,
  onInstall,
  onUsePhone,
}: {
  localMode: boolean;
  profiles: MarketEntry[];
  switching: string | null;
  onInstall: (entry: MarketEntry) => void;
  onUsePhone: () => void;
}) {
  if (!localMode) {
    return (
      <View style={styles.marketplaceIntro}>
        <View style={styles.marketplaceIcon}>
          <NativeIcon sf="storefront" material="storefront" size={30} color={colors.primary} />
        </View>
        <Txt variant="heading" style={styles.center}>Browse profiles on this phone</Txt>
        <Txt variant="muted" style={styles.center}>
          Marketplace profiles install into the phone runtime, not the paired desktop.
        </Txt>
        <Button
          title="Switch to this phone"
          loading={switching === 'phone'}
          disabled={Boolean(switching)}
          full
          onPress={onUsePhone}
        />
      </View>
    );
  }

  return (
    <View style={styles.section}>
      <View style={styles.marketplaceHeader}>
        <Txt variant="heading">Ready-made profiles</Txt>
        <Txt variant="muted">Add a preconfigured server profile.</Txt>
      </View>
      <MarketplaceProfileList
        profiles={profiles}
        switching={switching}
        onInstall={onInstall}
        emptyTitle="You have them all"
        emptySubtitle="Every marketplace profile is already installed."
      />
    </View>
  );
}

function ActionRow({
  sf,
  material,
  title,
  subtitle,
  onPress,
  loading = false,
  disabled = false,
  separator = false,
}: Pick<React.ComponentProps<typeof NativeIcon>, 'sf' | 'material'> & {
  title: string;
  subtitle: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  separator?: boolean;
}) {
  return (
    <InsetRow
      separator={separator}
      disabled={disabled || loading}
      dimmed={disabled && !loading}
      chevron={!loading}
      leading={
        <InsetRowIcon>
          <NativeIcon sf={sf} material={material} size={20} color={colors.primary} />
        </InsetRowIcon>
      }
      title={title}
      subtitle={subtitle}
      trailing={loading ? <ActivityIndicator size="small" color={colors.primary} /> : null}
      onPress={onPress}
    />
  );
}

const styles = StyleSheet.create({
  tabsWrap: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  content: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    flexGrow: 1,
    gap: spacing.xl,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  section: { gap: spacing.sm },
  sectionTitle: { paddingHorizontal: spacing.md },
  more: {
    width: ROW_ACCESSORY,
    height: ROW_ACCESSORY,
    marginRight: -spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: ROW_ACCESSORY / 2,
  },
  morePressed: { opacity: 0.5 },
  marketplaceIntro: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxxl,
  },
  marketplaceIcon: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
    borderRadius: radii.xl,
    borderCurve: 'continuous',
    backgroundColor: colors.primarySoft,
  },
  marketplaceHeader: {
    gap: 3,
    paddingHorizontal: spacing.xs,
    marginBottom: spacing.sm,
  },
  error: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.dangerSoft,
  },
  errorText: { flex: 1, color: colors.danger },
  center: { textAlign: 'center' },
});
