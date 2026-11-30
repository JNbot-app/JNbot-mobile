import React, { useState } from "react";
import { Pressable, StyleSheet, View, type FlexStyle } from "react-native";
import { elementProp } from "../../../generated/client-contract/uiExtension";
import { SegmentedTabs } from "../../SegmentedTabs";
import { Card as UiCard, Txt } from "../../ui";
import { colors, spacing } from "../../../theme/theme";
import { Children, NodeView, useHandler, type UiComponentProps } from "../UiView";
import { gapOf, num, records, str } from "./style";

const ALIGN: Record<string, FlexStyle["alignItems"]> = { start: "flex-start", center: "center", end: "flex-end", stretch: "stretch", baseline: "baseline" };
const JUSTIFY: Record<string, FlexStyle["justifyContent"]> = { start: "flex-start", center: "center", end: "flex-end", between: "space-between", around: "space-around" };

export function Stack({ p, c }: UiComponentProps) {
  const horizontal = p.direction === "horizontal";
  return (
    <View
      style={{
        flexDirection: horizontal ? "row" : "column",
        gap: gapOf(p.gap),
        alignItems: ALIGN[str(p.align)] ?? (horizontal ? "center" : "stretch"),
        justifyContent: JUSTIFY[str(p.justify)],
        flexWrap: p.wrap ? "wrap" : undefined,
      }}
    >
      <Children nodes={c} />
    </View>
  );
}

/** Wrapping columns; a phone fits at most two fixed columns. */
export function Grid({ p, c }: UiComponentProps) {
  const gap = gapOf(p.gap ?? "middle");
  const columns = num(p.columns);
  const basis = columns ? `${100 / Math.min(2, Math.max(1, Math.round(columns))) - 4}%` : Math.min(320, Math.max(120, num(p.minWidth) ?? 160));
  return (
    <View style={[styles.grid, { gap }]}>
      {(c ?? []).map((node, index) => (
        <View key={typeof node === "string" ? index : node.k ?? index} style={{ flexGrow: 1, flexBasis: basis as number, minWidth: 0 }}>
          <NodeView node={node} />
        </View>
      ))}
    </View>
  );
}

export function Card({ p, c }: UiComponentProps) {
  const onClick = useHandler(p.onClick);
  const title = str(p.title);
  const extra = elementProp(p.extra);
  const body = (
    <UiCard style={styles.card}>
      {(title || extra) && (
        <View style={styles.cardHeader}>
          {title ? <Txt variant="heading" style={styles.flex}>{title}</Txt> : <View style={styles.flex} />}
          {extra && <NodeView node={extra} />}
        </View>
      )}
      <Children nodes={c} />
    </UiCard>
  );
  return onClick ? <Pressable onPress={() => onClick()}>{body}</Pressable> : body;
}

export function Tabs({ p }: UiComponentProps) {
  const onChange = useHandler(p.onChange);
  const items = records(p.items).filter((item) => str(item.key));
  const [local, setLocal] = useState(() => str(p.defaultValue) || str(items[0]?.key));
  const active = str(p.value) || local;
  const current = items.find((item) => str(item.key) === active) ?? items[0];
  if (!items.length) return null;
  return (
    <View style={{ gap: spacing.md }}>
      <SegmentedTabs
        tabs={items.map((item) => ({ value: str(item.key), label: str(item.label, str(item.key)) }))}
        value={str(current?.key)}
        scrollable={items.length > 3}
        onChange={(key) => {
          setLocal(key);
          onChange?.(key);
        }}
      />
      <NodeView node={elementProp(current?.children)} />
    </View>
  );
}

export function Divider({ c }: UiComponentProps) {
  return (
    <View style={styles.divider}>
      <View style={styles.line} />
      {c?.length ? <Txt variant="faint">{c.filter((n) => typeof n === "string").join("")}</Txt> : null}
      {c?.length ? <View style={styles.line} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap" },
  card: { gap: spacing.md },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  flex: { flex: 1 },
  divider: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginVertical: spacing.xs },
  line: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
});
