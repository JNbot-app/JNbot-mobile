import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { UiPropValue } from "../../../generated/client-contract/uiExtension";
import { Txt } from "../../ui";
import { colors, spacing } from "../../../theme/theme";
import type { UiComponentProps } from "../UiView";
import { num, records, str, toneColor } from "./style";

const PALETTE = () => [colors.primary, colors.success, colors.warning, colors.danger, colors.info, colors.accent];

function points(value: UiPropValue | undefined) {
  return (Array.isArray(value) ? value : []).flatMap((entry) => {
    if (typeof entry === "number") return [{ x: "", y: entry }];
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];
    const point = entry as Record<string, UiPropValue>;
    const y = num(point.y ?? point.value);
    return y === undefined ? [] : [{ x: str(point.x ?? point.label), y }];
  });
}

/** Every chart type draws as bars on mobile; tap a bar to read its values. */
export function Chart({ p }: UiComponentProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const height = Math.min(320, Math.max(48, num(p.height) ?? 120));
  const series = useMemo(() => {
    const raw = Array.isArray(p.series) ? records(p.series) : [{ name: p.name, data: p.data, tone: p.tone }];
    return raw.map((s, i) => ({
      name: str(s.name),
      color: toneColor(s.tone) ?? PALETTE()[i % 6],
      points: points(s.data),
    }));
  }, [p.series, p.data, p.name, p.tone]);
  const count = Math.max(0, ...series.map((s) => s.points.length));
  if (!count) return null;
  const values = series.flatMap((s) => s.points.map((point) => point.y));
  const max = Math.max(...values, 0);
  const min = Math.min(...values, 0);
  const span = max - min || 1;
  const labels = (series.find((s) => s.points.length === count) ?? series[0]).points.map((point) => point.x);
  const index = selected ?? count - 1;

  return (
    <View style={{ gap: spacing.xs }}>
      <Txt variant="faint" numberOfLines={1}>
        {[labels[index], ...series.map((s) => s.points[index] && `${s.name ? `${s.name}: ` : ""}${s.points[index].y.toLocaleString()}`)]
          .filter(Boolean)
          .join("  ·  ")}
      </Txt>
      <View style={[styles.plot, { height }]}>
        {Array.from({ length: count }, (_, i) => (
          <Pressable key={i} style={styles.slot} onPress={() => setSelected(i)}>
            {series.map((s, si) => {
              const y = s.points[i]?.y;
              if (y === undefined) return null;
              return (
                <View
                  key={si}
                  style={{
                    flex: 1,
                    height: Math.max(1, (Math.abs(y - Math.max(min, 0)) / span) * height),
                    backgroundColor: s.color,
                    opacity: i === index ? 1 : 0.55,
                    borderRadius: 2,
                  }}
                />
              );
            })}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  plot: { flexDirection: "row", alignItems: "flex-end", gap: 2 },
  slot: { flex: 1, flexDirection: "row", alignItems: "flex-end", gap: 1, height: "100%" },
});
