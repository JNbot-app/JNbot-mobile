import React from 'react';
import { StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { SettingsGroup, NavRow } from '../settings/SettingsGroup';
import { SettingsField as Field } from '../settings/SettingsFields';
import { InlineError, PickerRow } from '../settings/SettingsPages';
import type { OptionSection } from '../../features/plugins/optionSchema';
import { PLUGIN_DESCRIPTION_MAX, PLUGIN_NAME_MAX } from '../../features/plugins/newPlugin';
import type { MacroScriptType } from '../../store/types';
import { colors, radii } from '../../theme/theme';

export type PluginInfoDraft = {
  name: string;
  description: string;
  scriptType: MacroScriptType;
  banner: string;
  config: OptionSection[];
  /** Profile UI: allowed sites, as typed (comma separated). */
  network: string;
};

/** Hosts from the "Allowed sites" field. */
export const parseSites = (text: string) => [...new Set(text.split(/[\s,]+/).map((site) => site.trim().toLowerCase()).filter(Boolean))];

const TYPES = [
  { label: 'Plugin', value: 'script', description: 'A full script that runs on its own.' },
  { label: 'Action', value: 'action', description: 'A short script you run while a bot is online.' },
  { label: 'Profile UI', value: 'profileUi', description: 'Views for a profile: player stats, a dashboard, bot tabs.' },
];

export const isImageUrl = (url: string) => /^https?:\/\/\S+$/i.test(url);

function optionSummary(config: OptionSection[]) {
  const count = config.reduce((total, section) => total + section.options.length, 0);
  if (!count) return 'None yet';
  const options = `${count} ${count === 1 ? 'option' : 'options'}`;
  return config.length > 1 ? `${options} in ${config.length} sections` : options;
}

/** General plugin details, like the desktop's Plugin settings dialog. */
export function PluginInfoForm({
  draft,
  error,
  onChange,
  onOpenOptions,
  onOpenCode,
}: {
  draft: PluginInfoDraft;
  error: string | null;
  onChange: (patch: Partial<PluginInfoDraft>) => void;
  onOpenOptions: () => void;
  /** Absent when the code editor is already open underneath. */
  onOpenCode?: () => void;
}) {
  const types = draft.scriptType === 'botExtension'
    ? [...TYPES, { label: 'Bot extension (deprecated)', value: 'botExtension', description: undefined }]
    : TYPES;
  return (
    <>
      {isImageUrl(draft.banner) ? (
        <Image source={{ uri: draft.banner }} style={styles.banner} contentFit="cover" transition={150} accessibilityLabel="Banner preview" />
      ) : null}
      <InlineError message={error} />
      <SettingsGroup title="General">
        <Field label="Name" value={draft.name} maxLength={PLUGIN_NAME_MAX} placeholder="Plugin name" onChangeText={(name) => onChange({ name })} />
        <Field label="Description" multiline value={draft.description} maxLength={PLUGIN_DESCRIPTION_MAX} placeholder="What does this plugin do?" onChangeText={(description) => onChange({ description })} />
        <PickerRow label="Type" title="Plugin type" options={types} value={draft.scriptType} onChange={(value) => onChange({ scriptType: value as MacroScriptType })} />
      </SettingsGroup>
      <SettingsGroup title="Contents">
        {onOpenCode ? <NavRow sf="chevron.left.forwardslash.chevron.right" material="code" title="Code" summary="Edit the source" onPress={onOpenCode} /> : null}
        <NavRow sf="slider.horizontal.3" material="tune" title="Options" summary={optionSummary(draft.config)} onPress={onOpenOptions} />
      </SettingsGroup>
      {draft.scriptType === 'profileUi' ? (
        <SettingsGroup title="Allowed sites" footer="The only sites this extension can fetch, separated by commas. *.example.com includes its subdomains.">
          <Field
            label="Sites"
            value={draft.network}
            placeholder="api.example.com"
            autoCapitalize="none"
            keyboardType="url"
            onChangeText={(network) => onChange({ network })}
          />
        </SettingsGroup>
      ) : null}
      <SettingsGroup title="Banner" footer="A wide image, about 800 × 200, shown at the top of the plugin.">
        <Field
          label="Image URL"
          value={draft.banner}
          placeholder="https://example.com/banner.jpg"
          autoCapitalize="none"
          keyboardType="url"
          onChangeText={(banner) => onChange({ banner: banner.trim() })}
        />
      </SettingsGroup>
    </>
  );
}

const styles = StyleSheet.create({
  banner: {
    width: '100%',
    aspectRatio: 4,
    borderRadius: radii.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
  },
});
