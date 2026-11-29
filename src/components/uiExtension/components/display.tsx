import React, { useContext, useMemo, useState } from "react";
import { ActivityIndicator, Image as RNImage, Pressable, ScrollView, StyleSheet, Text as RNText, View } from "react-native";
import {
  elementProp,
  isSafeImageUrl,
  parseMcText,
  playerSkinUrl,
  type UiPropValue,
} from "../../../generated/client-contract/uiExtension";
import { Badge, EmptyState, Txt } from "../../ui";
import { MCAvatar } from "../../MCAvatar";
import { colors, font, isDarkTheme, radii, spacing } from "../../../theme/theme";
import { Children, InlineChildren, NodeView, UiViewContext, textOf, useHandler, type UiComponentProps } from "../UiView";
import { icon, num, records, str, toneBackground, toneColor } from "./style";

const TYPE_COLOR: Record<string, () => string> = {
  secondary: () => colors.textMuted,
  success: () => colors.success,
  warning: () => colors.warning,
  danger: () => colors.danger,
};

export function Text({ p, c }: UiComponentProps) {
  const size = { small: font.size.sm, large: font.size.lg }[str(p.size)];
  return (
    <Txt
      selectable={!!p.copyable}
      numberOfLines={p.ellipsis ? 1 : undefined}
      style={{
        color: toneColor(p.color) ?? TYPE_COLOR[str(p.type)]?.(),
        fontSize: size,
        fontWeight: p.strong ? font.weight.semibold : undefined,
        fontStyle: p.italic ? "italic" : undefined,
        textDecorationLine: p.strike ? "line-through" : undefined,
        fontFamily: p.code ? "Menlo" : undefined,
        fontVariant: p.mono ? ["tabular-nums"] : undefined,
      }}
    >
      <InlineChildren nodes={c} />
    </Txt>
  );
}

export function Title({ p, c }: UiComponentProps) {
  const level = num(p.level) ?? 5;
  return (
    <Txt variant={level <= 2 ? "title" : "heading"} style={level >= 4 ? { fontSize: font.size.md } : undefined}>
      <InlineChildren nodes={c} />
    </Txt>
  );
}

export function McText({ p, c }: UiComponentProps) {
  const spans = useMemo(() => parseMcText(str(p.text) || textOf(c)), [p.text, c]);
  const light = !isDarkTheme();
  return (
    <Txt style={{ fontWeight: p.strong ? font.weight.semibold : undefined }}>
      {spans.map((span, i) => (
        <RNText
          key={i}
          style={{
            color: light && (span.color === "#FFFFFF" || span.color === "#FFFF55") ? colors.text : span.color,
            fontWeight: span.bold ? font.weight.bold : undefined,
            fontStyle: span.italic ? "italic" : undefined,
            textDecorationLine: span.underline ? "underline" : span.strike ? "line-through" : undefined,
          }}
        >
          {span.text}
        </RNText>
      ))}
    </Txt>
  );
}

export function Stat({ p }: UiComponentProps) {
  const color = toneColor(p.tone) ?? colors.primary;
  const delta = num(p.delta);
  const deltaText = delta === undefined ? str(p.delta) : `${delta >= 0 ? "▲" : "▼"} ${Math.abs(delta).toLocaleString()}`;
  return (
    <View style={styles.stat}>
      <View style={styles.row}>
        {p.icon ? <View style={[styles.statIcon, { backgroundColor: toneBackground(p.tone ?? "info") }]}>{icon(p.icon, color, 14)}</View> : null}
        <Txt variant="muted" numberOfLines={1} style={styles.flex}>{str(p.label)}</Txt>
      </View>
      <View style={styles.row}>
        <Txt variant="heading" style={styles.statValue} numberOfLines={1}>
          {str(p.prefix)}
          {typeof p.value === "number" ? p.value.toLocaleString() : str(p.value, "–")}
          {str(p.suffix)}
        </Txt>
        {deltaText ? (
          <Txt variant="faint" style={{ color: delta === undefined ? colors.textMuted : delta >= 0 ? colors.success : colors.danger }}>
            {deltaText}
          </Txt>
        ) : null}
      </View>
    </View>
  );
}

export function Tag({ p, c }: UiComponentProps) {
  const color = toneColor(p.tone ?? p.color) ?? colors.textMuted;
  return <Badge label={textOf(c)} color={color} bg={toneBackground(p.tone ?? p.color)} icon={icon(p.icon, color, 12)} />;
}

export function Progress({ p }: UiComponentProps) {
  const percent = Math.min(100, Math.max(0, num(p.percent) ?? 0));
  const label = str(p.label) || `${Math.round(percent)}%`;
  return (
    <View style={styles.row}>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${percent}%`, backgroundColor: toneColor(p.tone) ?? colors.primary }]} />
      </View>
      {p.showInfo !== false && <Txt variant="faint">{label}</Txt>}
    </View>
  );
}

const Cell = ({ value }: { value: UiPropValue | undefined }) => {
  const element = elementProp(value);
  if (element) return <NodeView node={element} />;
  return <Txt numberOfLines={1}>{typeof value === "number" ? value.toLocaleString() : str(value)}</Txt>;
};

export function Details({ p }: UiComponentProps) {
  return (
    <View style={{ gap: spacing.sm }}>
      {records(p.items).map((item, i) => (
        <View key={i} style={styles.detail}>
          <Txt variant="muted">{str(item.label)}</Txt>
          <View style={styles.detailValue}><Cell value={item.value} /></View>
        </View>
      ))}
    </View>
  );
}

/** Rows as a list; wide tables scroll sideways. */
export function Table({ p }: UiComponentProps) {
  const onRowClick = useHandler(p.onRowClick);
  const columns = records(p.columns).filter((column) => str(column.key));
  const rows = records(p.rows);
  const pageSize = p.pageSize === false ? rows.length : num(p.pageSize) ?? 10;
  const [shown, setShown] = useState(pageSize);
  if (!rows.length) return <Txt variant="muted">{str(p.empty) || "No data"}</Txt>;
  const width = (column: (typeof columns)[number]) => num(column.width) ?? 110;
  const align = (column: (typeof columns)[number]) =>
    column.align === "right" ? "flex-end" : column.align === "center" ? "center" : "flex-start";
  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View>
          <View style={[styles.tableRow, styles.tableHead]}>
            {columns.map((column) => (
              <View key={str(column.key)} style={{ width: width(column), alignItems: align(column) }}>
                <Txt variant="label" numberOfLines={1}>{str(column.title, str(column.key))}</Txt>
              </View>
            ))}
          </View>
          {rows.slice(0, shown).map((row, i) => (
            <Pressable
              key={str(row.key) || i}
              disabled={!onRowClick}
              onPress={() => onRowClick?.(str(row.key) || String(i))}
              style={({ pressed }) => [styles.tableRow, pressed && { backgroundColor: colors.surfaceHover }]}
            >
              {columns.map((column) => (
                <View key={str(column.key)} style={{ width: width(column), alignItems: align(column) }}>
                  <Cell value={row[str(column.key)]} />
                </View>
              ))}
            </Pressable>
          ))}
        </View>
      </ScrollView>
      {shown < rows.length && (
        <Pressable onPress={() => setShown((n) => n + pageSize)} style={styles.more}>
          <Txt variant="label" style={{ color: colors.primary }}>Show more</Txt>
        </Pressable>
      )}
    </View>
  );
}

export function Image({ p }: UiComponentProps) {
  if (!isSafeImageUrl(p.src)) return null;
  const width = num(p.width) ?? 120;
  const height = num(p.height) ?? width;
  return (
    <RNImage
      source={{ uri: p.src }}
      accessibilityLabel={str(p.alt)}
      resizeMode="contain"
      style={{ width, height, borderRadius: num(p.radius) ?? radii.sm }}
    />
  );
}

export function Icon({ p }: UiComponentProps) {
  return icon(p.name, toneColor(p.tone) ?? colors.textMuted, 18);
}

export function PlayerHead({ p }: UiComponentProps) {
  const name = str(p.name);
  return name ? <MCAvatar username={name} size={Math.min(128, num(p.size) ?? 32)} /> : null;
}

export function PlayerSkin({ p }: UiComponentProps) {
  const name = str(p.name);
  const height = Math.min(320, num(p.height) ?? 160);
  return name ? <RNImage source={{ uri: playerSkinUrl(name) }} resizeMode="contain" style={{ height, width: height / 2 }} /> : null;
}

export function PlayerName({ p }: UiComponentProps) {
  const { openPlayer } = useContext(UiViewContext);
  const name = str(p.name);
  if (!name) return null;
  return (
    <Pressable onPress={() => openPlayer(name)} style={styles.row} hitSlop={6}>
      {p.head !== false && <MCAvatar username={name} size={18} radius={4} />}
      <Txt style={{ color: colors.primary }} numberOfLines={1}>{name}</Txt>
    </Pressable>
  );
}

export function Empty({ p, c }: UiComponentProps) {
  return (
    <View style={{ alignItems: "center", gap: spacing.md }}>
      <EmptyState compact title={str(p.description) || "Nothing here"} />
      {c?.length ? <Children nodes={c} /> : null}
    </View>
  );
}

export function Loading() {
  return <ActivityIndicator color={colors.textMuted} style={{ paddingVertical: spacing.lg }} />;
}

/** No hover on a phone: just the content. */
export function Tooltip({ c }: UiComponentProps) {
  return <Children nodes={c} />;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  flex: { flex: 1 },
  stat: { gap: spacing.xs },
  statIcon: { width: 24, height: 24, borderRadius: radii.sm, alignItems: "center", justifyContent: "center" },
  statValue: { fontSize: font.size.xl, fontVariant: ["tabular-nums"] },
  track: { flex: 1, height: 6, borderRadius: radii.pill, backgroundColor: colors.surfaceAlt, overflow: "hidden" },
  fill: { height: "100%", borderRadius: radii.pill },
  detail: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md },
  detailValue: { flexShrink: 1, alignItems: "flex-end" },
  tableRow: { flexDirection: "row", gap: spacing.sm, paddingVertical: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSubtle },
  tableHead: { paddingTop: 0 },
  more: { alignItems: "center", paddingVertical: spacing.sm },
});
