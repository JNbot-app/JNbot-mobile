import React, { createContext, useCallback, useContext } from "react";
import {
  handlerId,
  type UiElement,
  type UiNode,
  type UiPropValue,
} from "../../generated/client-contract/uiExtension";
import { Txt } from "../ui";
import { RENDERERS } from "./components";

export interface UiViewContextValue {
  /** Run a sandbox handler; resolves with its error message, if any. */
  emit: (handler: string, args: unknown[]) => Promise<string | undefined>;
  openPlayer: (username: string) => void;
  openUrl: (url: string) => void;
}

export const UiViewContext = createContext<UiViewContextValue>({
  emit: async () => undefined,
  openPlayer: () => undefined,
  openUrl: () => undefined,
});

export interface UiComponentProps {
  p: Record<string, UiPropValue>;
  c?: UiNode[];
}

export function useHandler(value: UiPropValue | undefined) {
  const { emit } = useContext(UiViewContext);
  const id = handlerId(value);
  const call = useCallback((...args: unknown[]) => emit(id!, args), [emit, id]);
  return id ? call : undefined;
}

/** Children of a layout component. React Native needs loose text wrapped in a text element. */
export function Children({ nodes }: { nodes?: UiNode[] }) {
  if (!nodes) return null;
  return (
    <>
      {nodes.map((node, index) => (
        <NodeView key={typeof node === "string" ? index : node.k ?? `${node.t}-${index}`} node={node} />
      ))}
    </>
  );
}

export function NodeView({ node }: { node: UiNode | undefined }) {
  if (node === undefined) return null;
  if (typeof node === "string") return <TextNode text={node} />;
  const Renderer = RENDERERS[(node as UiElement).t];
  return Renderer ? <Renderer p={node.p ?? {}} c={node.c} /> : null;
}

/** Text outside a `<Text>` component, e.g. `<Stack>hello</Stack>`. */
const TextNode = ({ text }: { text: string }) => <Txt>{text}</Txt>;

/** Children inside a text component: strings stay inline so they keep its style. */
export function InlineChildren({ nodes }: { nodes?: UiNode[] }) {
  if (!nodes) return null;
  return (
    <>
      {nodes.map((node, index) =>
        typeof node === "string" ? node : <NodeView key={node.k ?? `${node.t}-${index}`} node={node} />,
      )}
    </>
  );
}

/** Plain text of children, for components that take a label. */
export const textOf = (nodes?: UiNode[]) =>
  (nodes ?? []).filter((node): node is string => typeof node === "string").join("");
