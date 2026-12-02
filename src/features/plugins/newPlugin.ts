/** Same limits as the desktop (app/src/common/pluginInfoLimits.ts) and MCP. */
export const PLUGIN_NAME_MAX = 60;
export const PLUGIN_DESCRIPTION_MAX = 300;

export function validateNewPlugin(name: string, description: string): { name?: string; description?: string } | null {
  if (!name) return { name: "Name is required" };
  if (name.length > PLUGIN_NAME_MAX) return { name: `Name must be ${PLUGIN_NAME_MAX} characters or fewer` };
  if (description.length > PLUGIN_DESCRIPTION_MAX)
    return { description: `Description must be ${PLUGIN_DESCRIPTION_MAX} characters or fewer` };
  return null;
}
