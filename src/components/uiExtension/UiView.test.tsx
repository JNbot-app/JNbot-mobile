jest.mock("@sentry/react-native", () => ({ captureException: jest.fn() }));
jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
jest.mock("@expo/vector-icons", () => ({ Ionicons: () => null, MaterialIcons: () => null }));
jest.mock("expo-symbols", () => ({ SymbolView: () => null }));
jest.mock("expo-image", () => ({ Image: () => null }));
jest.mock("../AppFeedback", () => ({ useFeedback: () => ({ showMessage: jest.fn() }) }));

import React from "react";
import { UI_COMPONENTS, type UiNode } from "../../generated/client-contract/uiExtension";
import { RENDERERS } from "./components";
import { NodeView, UiViewContext } from "./UiView";
const { act, create } = require("jest-expo/node_modules/react-test-renderer");

const el = (t: string, p?: Record<string, unknown> | null, ...c: UiNode[]) => ({ t, ...(p ? { p } : {}), ...(c.length ? { c } : {}) }) as UiNode;

const TREE = el(
  "Stack",
  null,
  el("Alert", { message: "Heads up", description: "Details here", tone: "warning" }),
  el("McItem", { name: "minecraft:diamond_sword", count: 3, label: "Sword" }),
  el("NumberInput", { value: 5, min: 0, max: 10, suffix: "blocks" }),
  el("Slider", { value: 40, min: 0, max: 100, onChange: { $h: "slide" } }),
  el("Collapse", { items: [{ key: "c1", label: "Section 1", children: { $el: el("Stack", null, "Hidden detail") } }] }),
  el("List", {
    onClick: { $h: "row" },
    items: [
      { key: "site-1", icon: "gift", title: "Site 1", description: "Ready", extra: "3h" },
      { key: "site-2", icon: { $el: el("McItem", { name: "stone" }) }, title: "Site 2" },
    ],
  }),
);

const texts = (root: any): string[] =>
  root.findAll((node: any) => ["string", "number"].includes(typeof node.props.children)).map((node: any) => String(node.props.children));

it("has a renderer for every component in the catalog", () => {
  expect(UI_COMPONENTS.filter((name) => !RENDERERS[name])).toEqual([]);
});

it("renders the components and sends clicks back", () => {
  const emit = jest.fn(async () => undefined);
  let tree: any;
  act(() => {
    tree = create(
      <UiViewContext.Provider value={{ emit, openPlayer: jest.fn(), openUrl: jest.fn() }}>
        <NodeView node={TREE} />
      </UiViewContext.Provider>,
    );
  });
  const shown = texts(tree.root);
  for (const text of ["Heads up", "Details here", "Sword", "blocks", "40", "Section 1", "Site 1", "Ready", "3h"]) expect(shown).toContain(text);
  expect(shown).not.toContain("Hidden detail");

  // Opening a section shows its content.
  act(() => tree.root.findAll((node: any) => node.props.onPress && texts(node).includes("Section 1"))[0].props.onPress());
  expect(texts(tree.root)).toContain("Hidden detail");

  // A list row sends its key.
  act(() => tree.root.findAll((node: any) => node.props.onPress && texts(node).includes("Site 2"))[0].props.onPress());
  expect(emit).toHaveBeenCalledWith("row", ["site-2"]);
});
