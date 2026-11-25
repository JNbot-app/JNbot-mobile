import { PLUGIN_DESCRIPTION_MAX, PLUGIN_NAME_MAX, validateNewPlugin } from "./newPlugin";

// Must match app/src/common/pluginInfoLimits.ts; MCP creates plugins up to these limits.
test("uses the same limits as the desktop and MCP", () => {
  expect([PLUGIN_NAME_MAX, PLUGIN_DESCRIPTION_MAX]).toEqual([60, 300]);
});

test("accepts names and descriptions the AI writes, up to the limits", () => {
  expect(validateNewPlugin("Bob's Auto-Farm (v2) & more!".padEnd(PLUGIN_NAME_MAX, "."), "d".repeat(PLUGIN_DESCRIPTION_MAX))).toBeNull();
});

test("rejects an empty name and anything over the limits", () => {
  expect(validateNewPlugin("", "")?.name).toBeDefined();
  expect(validateNewPlugin("n".repeat(PLUGIN_NAME_MAX + 1), "")?.name).toBeDefined();
  expect(validateNewPlugin("ok", "d".repeat(PLUGIN_DESCRIPTION_MAX + 1))?.description).toBeDefined();
});
