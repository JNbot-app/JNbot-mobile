import type { JNbotClient } from "../../client/JNbotClient";
import {
  UI_EXT_HOST_EVENT,
  UI_EXT_RENDER_EVENT,
  type UiHostRequest,
  type UiMountRequest,
  type UiMountResult,
  type UiRenderMessage,
} from "../../generated/client-contract/uiExtension";

export interface MountListener {
  render: (message: UiRenderMessage) => void;
  host: (request: UiHostRequest) => void;
}

const listeners = new Map<string, MountListener>();
let attachedTo: JNbotClient | null = null;
let detach: (() => void) | null = null;

/** One subscription per event for every mounted view, like the desktop. */
function attach(client: JNbotClient) {
  if (attachedTo === client) return;
  detach?.();
  attachedTo = client;
  const offRender = client.onUiExtension<UiRenderMessage>(UI_EXT_RENDER_EVENT, (message) => {
    const listener = listeners.get(message.mountId);
    if (listener) listener.render(message);
    else void client.uiExtension("UI_EXT_UNMOUNT", { mountId: message.mountId }).catch(() => undefined);
  });
  const offHost = client.onUiExtension<UiHostRequest>(UI_EXT_HOST_EVENT, (request) =>
    listeners.get(request.mountId)?.host(request),
  );
  detach = () => {
    offRender();
    offHost();
  };
}

export function mountSurface(client: JNbotClient, request: UiMountRequest, listener: MountListener) {
  attach(client);
  listeners.set(request.mountId, listener);
  const result = client
    .uiExtension<UiMountResult>("UI_EXT_MOUNT", request)
    .catch((error: unknown): UiMountResult => ({
      ok: false,
      reason: "error",
      error: error instanceof Error ? error.message : String(error),
    }));
  return {
    result,
    unmount: () => {
      listeners.delete(request.mountId);
      void client.uiExtension("UI_EXT_UNMOUNT", { mountId: request.mountId }).catch(() => undefined);
    },
  };
}

export function sendEvent(client: JNbotClient, mountId: string, handler: string, args: unknown[]) {
  return client
    .uiExtension<{ error?: string }>("UI_EXT_EVENT", { mountId, handler, args })
    .catch((error: unknown) => ({ error: error instanceof Error ? error.message : String(error) }));
}
