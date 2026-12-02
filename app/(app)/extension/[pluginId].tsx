import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Screen } from "../../../src/components/Screen";
import { EmptyState } from "../../../src/components/ui";
import { ExtensionOptionsButton } from "../../../src/components/uiExtension/ExtensionOptionsButton";
import { ExtensionSurface } from "../../../src/components/uiExtension/ExtensionSurface";
import { useSurfaceExtensions } from "../../../src/hooks/useExtensions";
import { spacing } from "../../../src/theme/theme";

/** Full-page view for a UI extension exporting a `page` surface. Mirrors the desktop `ExtensionPage`. */
export default function ExtensionPageScreen() {
  const router = useRouter();
  const { pluginId = "" } = useLocalSearchParams<{ pluginId: string }>();
  const { profileKey, extensions } = useSurfaceExtensions("page");
  const extension = extensions?.find((candidate) => candidate.pluginId === pluginId);

  return (
    <Screen
      back
      onBack={() => router.back()}
      title={extension?.title ?? ""}
      right={extension ? <ExtensionOptionsButton extension={extension} /> : null}
    >
      {extensions && !extension ? (
        <EmptyState title="This extension is not enabled on the current profile." />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {profileKey && pluginId ? (
            <ExtensionSurface profileKey={profileKey} pluginId={pluginId} surface="page" />
          ) : null}
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg },
});
