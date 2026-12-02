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
import { Image as ExpoImage } from "expo-image";
import { getTextureSource } from "../../bot/itemTextures";
import { colors, font, isDarkTheme, radii, spacing } from "../../../theme/theme";
import { Children, InlineChildren, NodeView, UiViewContext, textOf, useHandler, type UiComponentProps } from "../UiView";
import { icon, num, records, str, toneBackground, toneColor } from "./style";

const TYPE_COLOR: Record<string, () => string> = {
  secondary: () => colors.textMuted,
  success: () => colors.success,
  warning: () => colors.warning,
  danger: () => colors.danger,
};

/** Only set keys may be passed: an `undefined` value would wipe the theme's text style. */
export function Text({ p, c }: UiComponentProps) {
  const color = toneColor(p.color) ?? TYPE_COLOR[str(p.type)]?.();
  const fontSize = { small: font.size.sm, large: font.size.lg }[str(p.size)];
  return (
    <Txt
      selectable={!!p.copyable}
      numberOfLines={p.ellipsis ? 1 : undefined}
      style={[
        color && { color },
        fontSize && { fontSize },
        !!p.strong && styles.strong,
        !!p.italic && styles.italic,
        !!p.strike && styles.strike,
        !!p.code && styles.code,
        !!p.mono && styles.mono,
      ]}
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
    <Txt style={!!p.strong && styles.strong}>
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

/** Compact rows: an icon, a title, a description and something on the right. */
export function List({ p }: UiComponentProps) {
  const onClick = useHandler(p.onClick);
  const items = records(p.items);
  if (!items.length) return p.empty ? <Txt variant="muted">{str(p.empty)}</Txt> : null;
  return (
    <View>
      {items.map((item, i) => {
        const key = str(item.key) || String(i);
        const lead = elementProp(item.icon);
        const extra = elementProp(item.extra);
        return (
          <Pressable
            key={key}
            disabled={!onClick}
            onPress={() => onClick?.(key)}
            style={({ pressed }) => [styles.listRow, i > 0 && styles.listDivider, pressed && { backgroundColor: colors.surfaceHover }]}
          >
            {lead ? <NodeView node={lead} /> : icon(item.icon, colors.textMuted, 16)}
            <View style={styles.flex}>
              <Cell value={item.title} />
              {item.description != null && (
                <Txt variant="muted" numberOfLines={1}>{elementProp(item.description) ? <NodeView node={elementProp(item.description)!} /> : str(item.description)}</Txt>
              )}
            </View>
            {extra ? <NodeView node={extra} /> : item.extra != null && <Txt variant="muted">{str(item.extra)}</Txt>}
          </Pressable>
        );
      })}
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

const ALERT_ICONS: Record<string, string> = { success: "check", info: "info", warning: "warning", error: "close" };

export function Alert({ p }: UiComponentProps) {
  const tone = ["success", "info", "warning", "error"].includes(str(p.tone)) ? str(p.tone) : "info";
  const toneName = tone === "error" ? "danger" : tone;
  const color = toneColor(toneName) ?? colors.info;
  const description = str(p.description);
  return (
    <View style={[styles.alert, { backgroundColor: toneBackground(toneName) }]}>
      {p.showIcon !== false && icon(ALERT_ICONS[tone], color, 16)}
      <View style={styles.flex}>
        <Txt style={!!description && styles.strong}>{str(p.message)}</Txt>
        {description ? <Txt variant="muted">{description}</Txt> : null}
      </View>
    </View>
  );
}

export function McItem({ p }: UiComponentProps) {
  const name = str(p.name).trim().toLowerCase().replace(/^minecraft:/, "");
  if (!name) return null;
  const size = Math.min(64, Math.max(16, num(p.size) ?? 28));
  const count = num(p.count);
  const label = str(p.label);
  const source = getTextureSource(name);
  const glyph = (
    <View style={[styles.item, { width: size, height: size }]}>
      {source ? (
        <ExpoImage source={source} contentFit="contain" style={{ width: size - 4, height: size - 4 }} accessibilityLabel={label || name} />
      ) : (
        <Txt variant="faint" style={{ fontSize: Math.max(10, Math.round(size * 0.4)) }}>?</Txt>
      )}
      {count != null && count > 1 && <Txt style={styles.itemCount}>{Math.round(count)}</Txt>}
    </View>
  );
  if (!label) return glyph;
  return (
    <View style={styles.row}>
      {glyph}
      <Txt>{label}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  strong: { fontWeight: font.weight.semibold },
  italic: { fontStyle: "italic" },
  strike: { textDecorationLine: "line-through" },
  code: { fontFamily: "Menlo" },
  mono: { fontVariant: ["tabular-nums"] },
  alert: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, padding: spacing.md, borderRadius: radii.md },
  item: { alignItems: "center", justifyContent: "center", borderRadius: radii.sm, backgroundColor: colors.surfaceAlt },
  itemCount: { position: "absolute", right: 1, bottom: 0, fontSize: 10, fontWeight: font.weight.bold, lineHeight: 12 },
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
  listRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: spacing.sm },
  listDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSubtle },
  more: { alignItems: "center", paddingVertical: spacing.sm },
});
