import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';
import { ScreenSafeArea } from './ScreenSafeArea';
import { useRouter } from 'expo-router';
import { colors, FAB_SIZE, font, radii, spacing, useTheme } from '../theme/theme';
import { AddButton, DisclosureChevron, IconButton, StatusDot, Txt } from './ui';
import { ConnectionPill } from './ConnectionPill';
import { selectCanManageAccess, selectCanUsePlugins, useStore } from '../store/store';
import { usePendingMcpApprovals } from '../hooks/useMcp';
import { ProfileIcon } from './ProfileIcon';
import { useFeedback } from './AppFeedback';
import { useSafeBack } from '../hooks/useSafeBack';
import { BottomSheet } from './BottomSheet';
import { NativeIcon } from './NativeIcon';
import { JNbotLogo } from './JNbotLogo';
import { DropboxStorageIndicator } from './DropboxStorageIndicator';

type MenuPath = '/(app)/profiles' | '/(app)/plugin-marketplace' | '/(app)/ai' | '/(app)/logs' | '/(app)/settings' | '/(app)/shop' | '/(app)/info';

// Material 3 NavigationBar height; the system inset is added on top.
const ANDROID_TAB_BAR_HEIGHT = 80;

type ScreenAdd = { label: string; onPress: () => void; disabled?: boolean };

export function Screen({
  title,
  subtitle,
  onSubtitlePress,
  subtitleDotColor,
  children,
  right,
  add,
  back = false,
  onBack,
  beforeNavigate,
  showNotifications = false,
  menu = !back,
  edges = ['top', 'left', 'right'],
  tabBar = false,
}: {
  title: string;
  subtitle?: string;
  /** Makes the header subtitle a tappable switcher (e.g. profile picker). */
  onSubtitlePress?: () => void;
  /** Optional status dot shown before the subtitle. */
  subtitleDotColor?: string;
  children: React.ReactNode;
  right?: React.ReactNode;
  /** Primary create action: header button on iOS, floating action button on Android. */
  add?: ScreenAdd;
  back?: boolean;
  onBack?: () => void;
  beforeNavigate?: (navigate: () => void) => void;
  showNotifications?: boolean;
  /** Profile/notification menu in the header; hidden on pushed screens by default. */
  menu?: boolean;
  edges?: readonly Edge[];
  /** Screen lives under the native tab bar. Android sizes tab content to the full window, so reserve the bar's height. */
  tabBar?: boolean;
}) {
  const { theme } = useTheme();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { openNotifications } = useFeedback();
  const unread = useStore((state) => state.unread);
  const profile = useStore((state) => state.profiles.find((item) => item.id === state.activeProfileKey));
  return (
    <ScreenSafeArea key={theme} style={styles.safe} edges={edges}>
      <View style={[styles.header, back && styles.compactHeader]}>
        {back ? <BackButton onPress={onBack} /> : null}
        <View style={[styles.heading, back && styles.compactHeading]}>
          <Txt style={[styles.title, back && styles.compactTitle]} numberOfLines={1}>{title}</Txt>
          {subtitle ? (
            onSubtitlePress ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={subtitle}
                hitSlop={6}
                android_ripple={{ color: colors.surfaceHover, foreground: true }}
                onPress={onSubtitlePress}
                style={({ pressed }) => [
                  styles.subtitleBtn,
                  Platform.OS !== 'android' && pressed && { opacity: 0.65 },
                ]}
              >
                {subtitleDotColor ? <StatusDot color={subtitleDotColor} size={7} /> : null}
                <Txt variant="muted" numberOfLines={1} style={styles.subtitleBtnText}>
                  {subtitle}
                </Txt>
                <NativeIcon sf="chevron.down" material="keyboard-arrow-down" size={14} color={colors.textFaint} />
              </Pressable>
            ) : (
              <Txt variant="muted" numberOfLines={1} style={styles.subtitle}>{subtitle}</Txt>
            )
          ) : null}
        </View>
        <View style={styles.headerRight}>
          {right}
          {add && Platform.OS !== 'android' ? <AddButton accessibilityLabel={add.label} disabled={add.disabled} onPress={add.onPress} /> : null}
          {menu ? (
            <HeaderOverflow
              profile={profile}
              unread={unread}
              showNotifications={showNotifications}
              onNotifications={openNotifications}
              onNavigate={(path) => {
                const navigate = () => router.push(path);
                if (beforeNavigate) beforeNavigate(navigate);
                else navigate();
              }}
            />
          ) : null}
        </View>
      </View>
      <View style={[styles.body, tabBar && Platform.OS === 'android' && { paddingBottom: ANDROID_TAB_BAR_HEIGHT + bottom }]}>{children}</View>
      {add && Platform.OS === 'android' ? (
        <Fab {...add} bottom={(tabBar ? ANDROID_TAB_BAR_HEIGHT : 0) + bottom + spacing.lg} />
      ) : null}
    </ScreenSafeArea>
  );
}

function Fab({ label, onPress, disabled, bottom }: ScreenAdd & { bottom: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      android_ripple={{ color: colors.primaryOn, foreground: true }}
      style={[styles.fab, { bottom }, disabled && styles.fabDisabled]}
    >
      <NativeIcon sf="plus" material="add" size={24} color={colors.primaryOn} />
    </Pressable>
  );
}

export function BackButton({ onPress, label = 'Back' }: { onPress?: () => void; label?: string }) {
  const goBack = useSafeBack();
  const isAndroid = Platform.OS === 'android';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      android_ripple={{ color: colors.surfaceHover, borderless: true, radius: 22 }}
      onPress={onPress ?? goBack}
      style={({ pressed }) => [styles.backBtn, !isAndroid && pressed && { opacity: 0.65 }]}
    >
      <NativeIcon sf="chevron.backward" material="arrow-back" size={isAndroid ? 24 : 23} color={colors.text} />
    </Pressable>
  );
}

function HeaderOverflow({
  profile,
  unread,
  showNotifications,
  onNotifications,
  onNavigate,
}: {
  profile?: { name: string; shortName?: string; icon?: string | null; color?: string };
  unread: number;
  showNotifications: boolean;
  onNotifications: () => void;
  onNavigate: (path: MenuPath) => void;
}) {
  const [open, setOpen] = useState(false);
  const canUsePlugins = useStore(selectCanUsePlugins);
  const canManageAccess = useStore(selectCanManageAccess);
  const pendingApprovals = usePendingMcpApprovals();
  const navigate = (path: MenuPath) => {
    setOpen(false);
    onNavigate(path);
  };
  return (
    <>
      <DropboxStorageIndicator onPress={() => navigate('/(app)/settings')} />
      {showNotifications ? (
        <View>
          <IconButton accessibilityLabel="Open notifications" bg="transparent" onPress={onNotifications}>
            <NativeIcon sf={unread ? 'bell.fill' : 'bell'} material={unread ? 'notifications' : 'notifications-none'} size={22} color={unread ? colors.primary : colors.text} />
          </IconButton>
          {unread ? <View style={styles.unreadDot} /> : null}
        </View>
      ) : null}
      <IconButton accessibilityLabel="Open account and settings" bg="transparent" onPress={() => setOpen(true)}>
        <ProfileIcon uri={profile?.icon} color={profile?.color ?? colors.primary} size={30} radius={9} />
        {pendingApprovals ? <View style={styles.unreadDot} /> : null}
      </IconButton>
      <BottomSheet visible={open} onClose={() => setOpen(false)} accessibilityLabel="Page menu">
        <View style={styles.menu}>
          <View style={styles.menuHeader}>
            <JNbotLogo size={36} style={{ marginRight: spacing.sm }} />
            <View style={{ flex: 1 }}><Txt variant="heading">JNbot</Txt><Txt variant="muted">Account & runtime</Txt></View>
            <ConnectionPill />
          </View>
          <MenuRow
            icon={<ProfileIcon uri={profile?.icon} color={profile?.color} size={28} radius={9} />}
            title={profile?.shortName ?? profile?.name ?? 'Profiles'}
            subtitle="Choose the profile to manage"
            onPress={() => navigate('/(app)/profiles')}
          />
          {canUsePlugins ? <MenuRow icon={<NativeIcon sf="storefront" material="storefront" size={21} color={colors.text} />} title="Marketplace" subtitle="Install plugins, profiles, chains and more" onPress={() => navigate('/(app)/plugin-marketplace')} /> : null}
          {canManageAccess ? (
            <MenuRow
              icon={<NativeIcon sf="sparkles" material="auto-awesome" size={21} color={pendingApprovals ? colors.primary : colors.text} />}
              title="AI Assistants"
              subtitle={pendingApprovals ? `${pendingApprovals} waiting for your approval` : 'Let Claude or ChatGPT run your bots'}
              onPress={() => navigate('/(app)/ai')}
            />
          ) : null}
          <MenuRow icon={<NativeIcon sf="terminal" material="terminal" size={21} color={colors.text} />} title="Console logs" subtitle="Search and filter runtime output" onPress={() => navigate('/(app)/logs')} />
          {Platform.OS === 'android' ? <MenuRow icon={<NativeIcon sf="bag" material="shopping-bag" size={21} color={colors.text} />} title="Shop" subtitle="Remove ads and restore purchases" onPress={() => navigate('/(app)/shop')} /> : null}
          <MenuRow icon={<NativeIcon sf="gearshape" material="settings" size={21} color={colors.text} />} title="Settings" subtitle="Runtime, server, proxy, and app" onPress={() => navigate('/(app)/settings')} />
          <MenuRow icon={<NativeIcon sf="info.circle" material="info-outline" size={21} color={colors.text} />} title="Info" subtitle="About JNbot, resources, and community" onPress={() => navigate('/(app)/info')} />
        </View>
      </BottomSheet>
    </>
  );
}

function MenuRow({ icon, title, subtitle, onPress }: { icon: React.ReactNode; title: string; subtitle: string; onPress: () => void }) {
  const isAndroid = Platform.OS === 'android';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      android_ripple={{ color: colors.surfaceHover, foreground: true }}
      style={({ pressed }) => [styles.menuRow, !isAndroid && pressed && { backgroundColor: colors.surfaceHover }]}
    >
      <View style={styles.menuIcon}>{icon}</View>
      <View style={{ flex: 1 }}><Txt variant="heading" numberOfLines={1}>{title}</Txt><Txt variant="faint" numberOfLines={1}>{subtitle}</Txt></View>
      <DisclosureChevron size={17} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.md, gap: spacing.sm },
  compactHeader: { alignItems: 'center', paddingTop: spacing.xs, paddingLeft: spacing.xs },
  backBtn: {
    width: Platform.OS === 'android' ? 48 : 44,
    height: Platform.OS === 'android' ? 48 : 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: { flex: 1, minWidth: 0 },
  compactHeading: { alignSelf: 'center' },
  title: { fontSize: font.size.xxl, lineHeight: 40, letterSpacing: -1, fontWeight: font.weight.bold, color: colors.text },
  compactTitle: { fontSize: font.size.xl, lineHeight: 28, letterSpacing: -0.3 },
  subtitle: { marginTop: 1 },
  subtitleBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
    paddingVertical: 3,
    paddingHorizontal: 8,
    marginLeft: -8,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  subtitleBtnText: {
    flexShrink: 1,
    fontWeight: font.weight.medium,
  },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  unreadDot: { position: 'absolute', top: -1, right: -1, width: 9, height: 9, borderRadius: 5, backgroundColor: colors.danger, borderWidth: 2, borderColor: colors.bg },
  menu: { width: '100%', paddingHorizontal: spacing.md, paddingBottom: spacing.md },
  menuHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.sm, paddingBottom: spacing.md },
  menuRow: { minHeight: Platform.OS === 'android' ? 60 : 56, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm, borderRadius: radii.md, borderCurve: 'continuous', overflow: 'hidden' },
  menuIcon: { width: 34, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1 },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: radii.lg,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    elevation: 6,
  },
  fabDisabled: { opacity: 0.38 },
});
