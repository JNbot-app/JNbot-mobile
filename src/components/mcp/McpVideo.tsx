import React from "react";
import { Image, Linking, Pressable, StyleSheet, View } from "react-native";
import { Txt } from "../ui";
import { NativeIcon } from "../NativeIcon";
import { colors, palette, radii, spacing } from "../../theme/theme";

const VIDEO_ID = "P7op2CjSrrQ";
const VIDEO_URL = `https://www.youtube.com/watch?v=${VIDEO_ID}`;

/** Thumbnail that opens the video showing how to connect an AI assistant and what it can do. */
export function McpVideo() {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel="Watch how it works"
      onPress={() => void Linking.openURL(VIDEO_URL)}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
    >
      <Image source={{ uri: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg` }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      <View style={styles.mask}>
        <NativeIcon sf="play.circle.fill" material="play-circle" size={56} color={palette.white} />
      </View>
      <Txt style={styles.label}>Watch how it works</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { aspectRatio: 16 / 9, overflow: "hidden", borderRadius: radii.lg, borderCurve: "continuous", backgroundColor: colors.surface },
  mask: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", backgroundColor: colors.overlay },
  label: { position: "absolute", left: spacing.md, bottom: spacing.sm, color: palette.white, fontWeight: "600" },
});
