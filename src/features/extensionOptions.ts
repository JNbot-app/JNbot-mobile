import type { UiHostRequest } from "../generated/client-contract/uiExtension";

export type ExtensionOptionsRequest = Extract<UiHostRequest, { action: "openOptions" }>;

const requests = new Map<string, ExtensionOptionsRequest>();

/** The options an extension asked to show; the options screen reads them by plugin id. */
export function rememberExtensionOptions(request: ExtensionOptionsRequest) {
  requests.set(request.pluginId, request);
}

export const extensionOptions = (pluginId: string | undefined) =>
  pluginId ? requests.get(pluginId) : undefined;
