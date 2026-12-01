import React from "react";
import { useRouter } from "expo-router";
import type { UiExtensionInfo } from "../../generated/client-contract/uiExtension";
import { rememberExtensionOptions } from "../../features/extensionOptions";
import { colors } from "../../theme/theme";
import { NativeIcon } from "../NativeIcon";
import { IconButton } from "../ui";

/** Opens the options of a UI extension; hidden when it has none. Mirrors the desktop button. */
export function ExtensionOptionsButton({ extension }: { extension: UiExtensionInfo }) {
  const router = useRouter();
  const { pluginId, title, config } = extension;
  if (!config) return null;
  const open = () => {
    rememberExtensionOptions({ pluginId, name: title, config });
    router.push({ pathname: "/(app)/extension-options", params: { pluginId } });
  };
  return (
    <IconButton accessibilityLabel="Options" bg="transparent" onPress={open}>
      <NativeIcon sf="gearshape" material="settings" size={21} color={colors.text} />
    </IconButton>
  );
}
