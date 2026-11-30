import { useEffect, useState } from "react";
import type { UiSurface, UiSurfacesResult } from "../generated/client-contract/uiExtension";
import { useClient } from "../net/ConnectionProvider";
import { selectCanUseScripts, useStore } from "../store/store";

const cache = new Map<string, Promise<UiSurfacesResult>>();
const NONE: UiSurface[] = [];

/**
 * The views the active profile's UI extension provides (`null` while that is
 * being checked). Mirrors the desktop `useExtensionSurfaces`.
 */
export function useExtensionSurfaces(): Omit<UiSurfacesResult, "surfaces"> & {
  profileKey: string;
  surfaces: UiSurface[] | null;
} {
  const client = useClient();
  const canUseScripts = useStore(selectCanUseScripts);
  const profileKey = useStore((s) => s.activeProfileKey) ?? "";
  const script = useStore((s) => s.JNdata?.data?.[profileKey]?.profileUiAction as { pluginId?: string } | undefined);
  const editedAt = useStore((s) => s.macros.list.find((macro) => macro.pluginId === script?.pluginId)?.editedAt);
  const key = client && script && canUseScripts ? `${profileKey}\0${JSON.stringify(script)}\0${editedAt ?? ""}` : "";
  const [result, setResult] = useState<{ key: string; value: UiSurfacesResult }>({ key: "", value: { surfaces: NONE } });

  useEffect(() => {
    if (!key || !client) return undefined;
    let active = true;
    let request = cache.get(key);
    if (!request) {
      request = client.uiExtension<UiSurfacesResult>("UI_EXT_SURFACES", { profileKey }).catch(() => {
        // Ask again next time instead of hiding the extension until it is edited.
        cache.delete(key);
        return { surfaces: [] };
      });
      cache.set(key, request);
    }
    request.then((value) => active && setResult({ key, value }));
    return () => {
      active = false;
    };
  }, [client, key, profileKey]);

  if (!key) return { profileKey, surfaces: NONE };
  if (result.key !== key) return { profileKey, surfaces: null };
  return { ...result.value, profileKey, surfaces: result.value.surfaces ?? NONE };
}
