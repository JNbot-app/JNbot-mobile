import React from "react";
import { useRouter } from "expo-router";
import { rememberExtensionOptions } from "../../features/extensionOptions";
import { useExtensionSurfaces } from "../../hooks/useExtensionSurfaces";
import { colors } from "../../theme/theme";
import { NativeIcon } from "../NativeIcon";
import { IconButton } from "../ui";

/** Opens the options of the active profile's UI extension; hidden when it has none. Mirrors the desktop button. */
export function ExtensionOptionsButton() {
  const router = useRouter();
  const { pluginId, name, config } = useExtensionSurfaces();
  if (!pluginId || !config) return null;
  const open = () => {
    rememberExtensionOptions({ pluginId, name: name || "Options", config });
    router.push({ pathname: "/(app)/extension-options", params: { pluginId } });
  };
  return (
    <IconButton accessibilityLabel="Options" bg="transparent" onPress={open}>
      <NativeIcon sf="gearshape" material="settings" size={21} color={colors.text} />
    </IconButton>
  );
}
