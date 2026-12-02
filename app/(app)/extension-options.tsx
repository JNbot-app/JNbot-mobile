import React, { useMemo } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Screen } from "../../src/components/Screen";
import { PluginOptionInput } from "../../src/components/PluginOptions";
import { EmptyState, Txt } from "../../src/components/ui";
import { extensionOptions } from "../../src/features/extensionOptions";
import { presetValues } from "../../src/generated/client-contract/pluginPresets";
import { useClient } from "../../src/net/ConnectionProvider";
import type { SerializableOption } from "../../src/runtime/types";
import { useStore } from "../../src/store/store";
import { spacing } from "../../src/theme/theme";

/** Options of the profile's UI extension, opened by `app.openOptions()`. */
export default function ExtensionOptionsScreen() {
  const router = useRouter();
  const client = useClient();
  const { pluginId } = useLocalSearchParams<{ pluginId: string }>();
  const request = extensionOptions(pluginId);
  const stored = useStore((s) => (pluginId ? s.settings.scripts?.[pluginId] : undefined));
  const values = useMemo(() => presetValues(stored), [stored]);
  const alts = useStore((s) => s.alts);
  const altOptions = useMemo(() => alts.map((alt) => ({ label: alt.username, value: alt.username })), [alts]);

  return (
    <Screen back onBack={() => router.back()} title={request?.name ?? "Options"}>
      <ScrollView contentContainerStyle={styles.content}>
        {request && request.config.length ? (
          request.config.map((section) => (
            <View key={section.name} style={styles.section}>
              {section.name ? <Txt variant="label">{section.name}</Txt> : null}
              {section.options.map((option) => (
                <PluginOptionInput
                  key={option.id}
                  option={option as unknown as SerializableOption}
                  value={values[option.id] ?? option.defaultValue}
                  altOptions={altOptions}
                  onChange={(value) => void client?.updateSettings({ path: ["scripts", request.pluginId, option.id], value })}
                />
              ))}
            </View>
          ))
        ) : (
          <EmptyState title="No options" />
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.xl },
  section: { gap: spacing.md },
});
