import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Button, Txt } from "../ui";
import { NativeIcon } from "../NativeIcon";
import { McpVideo } from "./McpVideo";
import { colors, radii, spacing } from "../../theme/theme";

type ChatMessage = { from: "you" | "other"; text: string; tool?: string };

const CHAT: ChatMessage[] = [
  { from: "you", text: "How are my bots doing?" },
  { from: "other", tool: "Checked 4 bots", text: "3 of 4 are online. Farmer_2 was kicked 10 minutes ago. Reconnect it?" },
  { from: "you", text: "Yes, and start the farm script on all of them." },
  { from: "other", tool: "Started 4 scripts", text: "Done. All 4 bots are online and farming." },
];

function ChatBubble({ from, text, tool }: ChatMessage) {
  const mine = from === "you";
  return (
    <View style={[styles.bubbleWrap, mine && { alignItems: "flex-end" }]}>
      {tool ? (
        <View style={styles.tool}>
          <NativeIcon sf="checkmark.circle" material="check-circle-outline" size={13} color={colors.textFaint} />
          <Txt variant="faint">{tool}</Txt>
        </View>
      ) : null}
      <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
        <Txt style={{ color: mine ? colors.primaryOn : colors.text }}>{text}</Txt>
      </View>
    </View>
  );
}

/** Shown before anything is connected: what chatting with your bots looks like, and one way in. */
export function McpWelcome({ onStart }: { onStart: () => void }) {
  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <View style={{ gap: spacing.sm }}>
        <Txt variant="title">Chat with your bots</Txt>
        <Txt variant="muted">Connect an AI assistant and run JNbot in your own words. You decide what it may do.</Txt>
      </View>
      <View style={styles.chat}>
        {CHAT.map((message, index) => <ChatBubble key={index} {...message} />)}
      </View>
      <View style={{ gap: spacing.sm }}>
        <Button title="Get started" onPress={onStart} />
        <Txt variant="faint" style={{ textAlign: "center" }}>Free with Claude. Also works with ChatGPT and other AI apps.</Txt>
      </View>
      <McpVideo />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, gap: spacing.xl },
  chat: { gap: spacing.md, padding: spacing.lg, borderRadius: radii.lg, borderCurve: "continuous", backgroundColor: colors.surface },
  bubbleWrap: { gap: 4, alignItems: "flex-start" },
  tool: { flexDirection: "row", alignItems: "center", gap: 4 },
  bubble: { maxWidth: "85%", paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radii.lg, borderCurve: "continuous" },
  mine: { backgroundColor: colors.primary, borderBottomRightRadius: radii.sm },
  theirs: { backgroundColor: colors.surfaceAlt, borderBottomLeftRadius: radii.sm },
});
