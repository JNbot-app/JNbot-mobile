import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Linking, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import type { UiHostRequest, UiNode, UiSurface } from "../../generated/client-contract/uiExtension";
import { rememberExtensionOptions } from "../../features/extensionOptions";
import { useClient } from "../../net/ConnectionProvider";
import { colors, spacing } from "../../theme/theme";
import { useFeedback } from "../AppFeedback";
import { Button, EmptyState } from "../ui";
import { mountSurface, sendEvent } from "./extensionClient";
import { renderCache } from "./renderCache";
import { NodeView, UiViewContext, type UiViewContextValue } from "./UiView";

type State =
  | { status: "loading" }
  | { status: "none" }
  | { status: "error"; error: string }
  | { status: "ready"; tree: UiNode | null };

let nextMount = 0;

/** One view of a profile's UI extension. Mirrors the desktop `ExtensionSurface`. */
export function ExtensionSurface({
  profileKey,
  pluginId,
  surface,
  props,
  fallback = null,
}: {
  profileKey: string;
  pluginId: string;
  surface: UiSurface;
  props?: Record<string, unknown>;
  fallback?: React.ReactNode;
}) {
  const client = useClient();
  const router = useRouter();
  const { showMessage } = useFeedback();
  const propsKey = JSON.stringify(props ?? {});
  const cacheKey = `${profileKey}\0${pluginId}\0${surface}\0${propsKey}`;
  const cachedState = (): State => {
    const tree = renderCache.get(cacheKey);
    return tree === undefined ? { status: "loading" } : { status: "ready", tree };
  };
  const [state, setState] = useState<State>(cachedState);
  const [attempt, setAttempt] = useState(0);
  const [mountId, setMountId] = useState("");
  // Events wait for the mount, as a remembered tree is shown before it.
  const mounted = useRef<Promise<unknown>>(Promise.resolve());

  const openPlayer = (username: string) => router.push({ pathname: "/(app)/alt/[username]", params: { username } });
  const openUrl = (url: string) => void Linking.openURL(url);
  const host = useRef<(request: UiHostRequest) => void>(undefined);
  host.current = (request) => {
    switch (request.action) {
      case "openPlayer":
        return openPlayer(request.username);
      case "openOptions":
        rememberExtensionOptions(request);
        return router.push({ pathname: "/(app)/extension-options", params: { pluginId: request.pluginId } });
      case "openUrl":
        return openUrl(request.url);
      case "copy":
        return void Clipboard.setStringAsync(request.text).then(() => showMessage("Copied", "success"));
      case "notify":
        return showMessage(request.message, request.tone ?? "info");
    }
  };

  useEffect(() => {
    if (!client || !profileKey) return undefined;
    const id = `mobile-${Date.now().toString(36)}-${++nextMount}`;
    let active = true;
    setMountId(id);
    setState(cachedState());
    const { result, unmount } = mountSurface(
      client,
      { mountId: id, profileKey, pluginId, surface, props: JSON.parse(propsKey), platform: "mobile" },
      {
        render: (rendered) => {
          if (rendered.error !== undefined) {
            renderCache.delete(cacheKey);
            setState({ status: "error", error: rendered.error });
            return;
          }
          renderCache.set(cacheKey, rendered.tree ?? null);
          setState({ status: "ready", tree: rendered.tree ?? null });
        },
        host: (request) => host.current?.(request),
      },
    );
    mounted.current = result;
    result.then((mount) => {
      if (!active || mount.ok) return;
      renderCache.delete(cacheKey);
      setState(mount.reason === "none" ? { status: "none" } : { status: "error", error: mount.error });
    });
    return () => {
      active = false;
      unmount();
    };
  }, [client, profileKey, pluginId, surface, propsKey, attempt]);

  const context = useMemo<UiViewContextValue>(
    () => ({
      emit: (handler, args) =>
        client
          ? mounted.current.then(() => sendEvent(client, mountId, handler, args)).then((reply) => reply?.error)
          : Promise.resolve(undefined),
      openPlayer,
      openUrl,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [client, mountId],
  );

  switch (state.status) {
    case "none":
      return <>{fallback}</>;
    case "loading":
      return <ActivityIndicator color={colors.textMuted} style={{ paddingVertical: spacing.xl }} />;
    case "error":
      return (
        <View style={{ alignItems: "center", gap: spacing.md }}>
          <EmptyState compact title="This view failed" subtitle={state.error} />
          <Button small variant="secondary" title="Retry" onPress={() => setAttempt((n) => n + 1)} />
        </View>
      );
    case "ready":
      return (
        <UiViewContext.Provider value={context}>
          <View style={{ gap: spacing.md }}>
            <NodeView node={state.tree ?? undefined} />
          </View>
        </UiViewContext.Provider>
      );
  }
}
