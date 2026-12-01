import { useCallback, useEffect, useMemo, useState } from "react";
import * as Haptics from "expo-haptics";
import {
  enabledExtensions,
  type UiExtensionInfo,
  type UiSurface,
  type UiSurfacesResult,
} from "../generated/client-contract/uiExtension";
import { useClient } from "../net/ConnectionProvider";
import { actions, selectCanUseScripts, useStore, type AppState } from "../store/store";

const cache = new Map<string, Promise<UiSurfacesResult>>();
const NONE: UiExtensionInfo[] = [];

const enabledList = (state: AppState) => {
  const data = state.JNdata?.data?.[state.activeProfileKey ?? ""];
  return enabledExtensions(data?.profileUiActions, state.macros.list, state.settings.pluginData, data?.disallowedPlugins);
};

/**
 * The active profile's UI extensions that started (`null` while that is being
 * checked). Mirrors the desktop `useExtensions`.
 */
export function useExtensions(): { profileKey: string; extensions: UiExtensionInfo[] | null } {
  const client = useClient();
  const canUseScripts = useStore(selectCanUseScripts);
  const profileKey = useStore((s) => s.activeProfileKey) ?? "";
  // A string, so the selector is stable while nothing relevant changes.
  const versions = useStore((s) => {
    const list = enabledList(s);
    if (!list.length) return "";
    const editedAt = (pluginId: string) => s.macros.list.find((macro) => macro.pluginId === pluginId)?.editedAt ?? "";
    return JSON.stringify([profileKey, list.map(({ pluginId, script }) => [script ?? pluginId, editedAt(pluginId)])]);
  });
  const key = client && canUseScripts ? versions : "";
  const [result, setResult] = useState<{ key: string; value: UiExtensionInfo[] }>({ key: "", value: NONE });

  useEffect(() => {
    if (!key || !client) return undefined;
    let active = true;
    let request = cache.get(key);
    if (!request) {
      request = client.uiExtension<UiSurfacesResult>("UI_EXT_SURFACES", { profileKey }).catch(() => {
        // Ask again next time instead of hiding the extensions until one is edited.
        cache.delete(key);
        return { extensions: NONE };
      });
      cache.set(key, request);
    }
    request.then((value) => active && setResult({ key, value: value.extensions ?? NONE }));
    return () => {
      active = false;
    };
  }, [client, key, profileKey]);

  if (!key) return { profileKey, extensions: NONE };
  return { profileKey, extensions: result.key === key ? result.value : null };
}

/** The active profile's extensions that have a view for `surface` (`null` while loading). */
export function useSurfaceExtensions(surface: UiSurface) {
  const { profileKey, extensions } = useExtensions();
  const list = useMemo(
    () => extensions && extensions.filter((extension) => extension.surfaces.includes(surface)),
    [extensions, surface],
  );
  return { profileKey, extensions: list };
}

/** Show or hide a UI extension on the active profile. Mirrors the desktop `setExtension`. */
export async function setExtensionEnabled(
  client: { profileAction: (event: string, data: unknown) => Promise<unknown> } | null | undefined,
  pluginId: string,
  extension: boolean,
) {
  const pluginData = useStore.getState().settings.pluginData ?? {};
  const value = { ...pluginData[pluginId], pinned: !!pluginData[pluginId]?.pinned, extension };
  if (process.env.EXPO_OS === "ios") void Haptics.selectionAsync().catch(() => {});
  actions.applySettingsPatches({ path: ["pluginData", pluginId], value });
  await client?.profileAction("UPDATE_PLUGIN_DATA", { ...pluginData, [pluginId]: value });
}

/** Whether a UI extension shows on the active profile, and a function to switch it. */
export function useExtensionToggle(pluginId?: string) {
  const client = useClient();
  const enabled = useStore((s) => !!pluginId && enabledList(s).some((extension) => extension.pluginId === pluginId));
  const toggle = useCallback(
    () => (pluginId ? setExtensionEnabled(client, pluginId, !enabled) : undefined),
    [client, enabled, pluginId],
  );
  return { enabled, toggle };
}
