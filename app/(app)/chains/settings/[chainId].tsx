import React, { useEffect, useMemo, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { PluginOptionInput, type Choice } from "../../../../src/components/PluginOptions";
import { PluginOptionsView } from "../../../../src/components/automation/PluginOptionsView";
import { dependencyKey, isRecord, resolveOptionValue } from "../../../../src/components/automation/optionHelpers";
import { Button, EmptyState, Txt } from "../../../../src/components/ui";
import { useFeedback } from "../../../../src/components/AppFeedback";
import { createChainPatches, DEFAULT_CHAIN_OPTIONS, getChainOptions, saveChainOptionsPatch } from "../../../../src/features/chains";
import { chainPluginId } from "../../../../src/generated/client-contract/chains";
import { useClient } from "../../../../src/net/ConnectionProvider";
import { actions, selectCanUseScripts, useStore } from "../../../../src/store/store";
import type { Chain, ChainOptions } from "../../../../src/store/types";
import type { PluginRunDescriptor, SerializableOption } from "../../../../src/runtime/types";
import type { SettingsPatch } from "../../../../src/generated/client-contract/mobileClientContract";
import { colors, spacing } from "../../../../src/theme/theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Screen } from "../../../../src/components/Screen";

const SETTINGS_OPTIONS: SerializableOption[] = [
  { id: "name", type: "input", label: "Chain name", placeholder: "e.g. Daily rewards" },
  { id: "description", type: "input", label: "Description", placeholder: "What does this chain do?" },
];

/** Account selection every chain has, saved with its own options. */
const ACCOUNT_OPTIONS: SerializableOption[] = [
  { id: "gamemode", type: "gamemodeSelect", label: "Game mode" },
  { id: "altRange", type: "altRange", label: "Account range" },
  { id: "withTags", type: "tagsSelect", label: "Only these tags", clearable: true, defaultValue: [] },
  { id: "ignoreAlts", type: "altsSelect", label: "Skip accounts", clearable: true, defaultValue: [] },
  { id: "withRanks", type: "switch", label: "Only accounts with a rank", defaultValue: false },
  { id: "withGkits", type: "switch", label: "Only accounts with a gkit", defaultValue: false },
];

/** A chain's settings, or (with `view=options`) its options. */
export default function ChainSettings() {
  const { chainId, view } = useLocalSearchParams<{ chainId: string; view?: "settings" | "options" }>();
  const creating = chainId === "new";
  const chain = useStore((state) => state.settings.scripts.chains?.[chainId]);
  const canUseScripts = useStore(selectCanUseScripts);
  const showOptions = !creating && view === "options";

  const title = creating ? "New chain" : showOptions ? "Chain options" : "Chain settings";
  if (!creating && !chain) return <Screen title={title} back><EmptyState title="Chain not found" subtitle="It may have been removed from this profile." /></Screen>;
  if (!canUseScripts) return <Screen title={title} back><EmptyState title="Scripts unavailable" subtitle="This access link does not permit editing chains." /></Screen>;

  return <Screen title={title} back>
    {showOptions && chain ? <OptionsView chain={chain} /> : <SettingsForm chainId={chainId} chain={chain} />}
  </Screen>;
}

/** The chain's name and description, saved with a button. */
function SettingsForm({ chainId, chain }: { chainId: string; chain?: Chain }) {
  const client = useClient();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showMessage } = useFeedback();
  const settings = useStore((state) => state.settings);
  const current = chain ? getChainOptions(settings, chain) : DEFAULT_CHAIN_OPTIONS;
  const [fields, setFields] = useState({ name: chain ? current.name : "", description: current.description ?? "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    if (!client || saving) return;
    const name = fields.name.trim();
    if (!name) return setError("Enter a chain name.");
    setSaving(true);
    const next: ChainOptions = { ...current, name, description: fields.description.trim() };
    try {
      if (chain) {
        await client.updateSettings(saveChainOptionsPatch(chainId, { ...settings.scripts[chainId], ...next }));
        router.back();
      } else {
        const id = String(Date.now());
        await client.updateSettings(createChainPatches({ id, name, chains: [] }, next));
        // Continue with the new chain's options.
        router.replace({ pathname: "/(app)/chains/[chainId]", params: { chainId: id } });
        router.push({ pathname: "/(app)/chains/settings/[chainId]", params: { chainId: id, view: "options" } });
      }
    } catch (error) {
      showMessage(error instanceof Error ? error.message : "Could not save chain settings.", "error");
    } finally {
      setSaving(false);
    }
  };

  return <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.root}>
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      {SETTINGS_OPTIONS.map((option) => <PluginOptionInput
        key={option.id}
        option={option}
        value={fields[option.id as keyof typeof fields]}
        altOptions={[]}
        onChange={(value) => {
          setError("");
          setFields((current) => ({ ...current, [option.id]: typeof value === "string" ? value : "" }));
        }}
      />)}
      {error ? <Txt accessibilityRole="alert" style={{ color: colors.danger }}>{error}</Txt> : null}
    </ScrollView>
    <View style={[styles.footer, { paddingBottom: Math.max(spacing.lg, insets.bottom + spacing.sm) }]}>
      <Button title={chain ? "Save settings" : "Create chain"} full loading={saving} disabled={saving} onPress={() => void save()} />
    </View>
  </KeyboardAvoidingView>;
}

/** Like a plugin's options: the chain's own, then account selection, saved as they change. */
function OptionsView({ chain }: { chain: Chain }) {
  const client = useClient();
  const settings = useStore((state) => state.settings);
  const alts = useStore((state) => state.alts);
  const jndata = useStore((state) => state.JNdata);
  const activeProfileKey = useStore((state) => state.activeProfileKey);
  const errorKey = chainPluginId(chain.id);
  const optionErrors = useStore((state) => state.optionErrors[errorKey]);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const pending = useRef(new Map<string, unknown>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const gamemodeOptions = useMemo<Choice[]>(() => {
    const modes = activeProfileKey ? jndata?.data[activeProfileKey]?.gamemodes ?? [] : [];
    return modes.map((gamemode) => ({ label: gamemode, value: gamemode.toLowerCase() }));
  }, [activeProfileKey, jndata]);

  const descriptor = useMemo<PluginRunDescriptor>(() => ({
    info: { pluginId: chain.id, name: chain.name ?? "Chain" } as PluginRunDescriptor["info"],
    source: "installed",
    allowed: true,
    sections: [
      ...(chain.config ?? []).map((section, index) => ({
        id: `config-${index}`,
        name: section.name,
        options: section.options as SerializableOption[],
      })),
      {
        id: "accounts",
        name: "Account selection",
        options: ACCOUNT_OPTIONS.map((option) => option.type === "gamemodeSelect" ? { ...option, options: gamemodeOptions } : option),
      },
    ],
    values: {},
  }), [chain, gamemodeOptions]);
  const allOptions = useMemo(() => descriptor.sections.flatMap((section) => section.options), [descriptor]);
  const values: Record<string, unknown> = { ...settings.scripts[chain.id], ...getChainOptions(settings, chain) };

  const flush = () => {
    timer.current = null;
    if (!client || !pending.current.size) return;
    const patches: SettingsPatch[] = Array.from(pending.current, ([id, value]) => ({ path: ["scripts", chain.id, id], value }));
    pending.current.clear();
    void client.updateSettings(patches).catch(() => undefined);
  };
  // Send what is still waiting when leaving the screen.
  const flushRef = useRef(flush);
  flushRef.current = flush;
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    flushRef.current();
  }, []);

  const change = (option: SerializableOption, next: unknown) => {
    // Options keyed by another field store one value per choice of that field.
    const key = dependencyKey(option, allOptions, values);
    const current = values[option.id];
    const value = key ? { ...(isRecord(current) ? current : {}), [key]: next } : next;
    actions.clearOptionError(errorKey, option.id);
    actions.applySettingsPatches({ path: ["scripts", chain.id, option.id], value });
    pending.current.set(option.id, value);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, 400);
  };

  return <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
    <PluginOptionsView
      descriptor={descriptor}
      optionErrors={optionErrors}
      values={values}
      collapsed={collapsed}
      onToggleCollapse={(id) => setCollapsed((current) => ({ ...current, [id]: !current[id] }))}
      onChange={change}
      altOptions={alts.map((alt) => ({ label: alt.username, value: alt.username }))}
      tagOptions={settings.altTags.map((tag) => ({ label: tag.name, value: tag.id }))}
      allOptions={allOptions}
      resolveOptionValue={resolveOptionValue}
    />
  </ScrollView>;
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },
  root: { flex: 1 },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSubtle },
});
