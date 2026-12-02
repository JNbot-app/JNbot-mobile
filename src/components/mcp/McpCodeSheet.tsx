import React, { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { List } from "../List";
import { highlightLines } from "../../features/plugins/code/highlight";
import { codeTextStyle, tokenColor } from "../pluginEditor/codeTheme";
import { Txt } from "../ui";
import { McpSheet } from "./McpSheet";
import { colors, spacing } from "../../theme/theme";

export type CodeReview =
  | { title: string; code: string; language: "js" | "ts" }
  | { title: string; changedLines: string[] };

type Line = { key: string; number: string; color?: string; bg?: string; spans: Array<{ text: string; color: string }> };

/** `-12 old` / `+12 new` entries from the backend's plugin preview. */
const diffLines = (changedLines: string[]): Line[] =>
  changedLines.map((line, index) => {
    const added = line.startsWith("+");
    const [number, ...rest] = line.slice(1).split(" ");
    return {
      key: String(index),
      number: `${added ? "+" : "−"}${number}`,
      color: added ? colors.success : colors.danger,
      bg: added ? colors.successSoft : colors.dangerSoft,
      spans: [{ text: rest.join(" ") || " ", color: colors.text }],
    };
  });

/** Full-screen, read-only review of code an AI wants to run or a plugin change it wants to save. */
export function McpCodeSheet({ review, onClose }: { review?: CodeReview; onClose: () => void }) {
  const lines = useMemo<Line[]>(() => {
    if (!review) return [];
    if ("changedLines" in review) return diffLines(review.changedLines);
    return highlightLines(review.code, review.language).map((line) => ({
      key: String(line.number),
      number: String(line.number),
      spans: line.spans.map((span) => ({ text: span.text, color: tokenColor(span.type) })),
    }));
  }, [review]);
  const width = useMemo(
    () => Math.max(320, ...lines.map((line) => line.spans.reduce((sum, span) => sum + span.text.length, 0) * 8 + 76)),
    [lines],
  );

  return (
    <McpSheet visible={Boolean(review)} title={review?.title} onClose={onClose}>
        <ScrollView horizontal contentContainerStyle={{ width }}>
          <List
            data={lines}
            keyExtractor={(line) => line.key}
            initialNumToRender={40}
            windowSize={7}
            contentContainerStyle={styles.list}
            ListEmptyComponent={<Txt variant="muted" style={{ padding: spacing.lg }}>No changes.</Txt>}
            renderItem={({ item }) => (
              <View style={[styles.row, item.bg ? { backgroundColor: item.bg } : null]}>
                <Text accessible={false} style={[styles.code, styles.number, item.color ? { color: item.color } : null]}>{item.number}</Text>
                <Text selectable numberOfLines={1} style={[styles.code, styles.source]}>
                  {item.spans.map((span, index) => <Text key={index} style={{ color: span.color }}>{span.text}</Text>)}
                </Text>
              </View>
            )}
          />
        </ScrollView>
    </McpSheet>
  );
}

const styles = StyleSheet.create({
  list: { paddingVertical: spacing.sm, paddingBottom: spacing.xl },
  row: { flexDirection: "row", paddingRight: spacing.lg },
  code: codeTextStyle,
  number: { minWidth: 56, paddingRight: spacing.md, textAlign: "right", color: colors.textFaint },
  source: { flex: 1 },
});
