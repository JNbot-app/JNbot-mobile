import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { McRun } from "../../generated/client-contract/mcText";
import type { ChatClick } from "../../features/chat";
import type { DialogValue, ScreenPrompt } from "../../features/inventory";
import { DialogInputField } from "./DialogInputField";
import { ItemIcon } from "./ItemIcon";
import { McText } from "./McText";
import type { McFonts } from "./useMcFonts";

type Props = {
  dialog: Extract<ScreenPrompt, { kind: "dialog" }>;
  fonts: McFonts;
  values: Record<string, DialogValue>;
  setValue: (key: string, value: DialogValue) => void;
  onClick: (click: NonNullable<McRun["click"]>) => void;
  onButton: (button: number) => void;
};

// In GUI pixels, like the game
const BUTTON_HEIGHT = 20;
const BUTTON_GAP = 4;
const MIN_WIDTH = 200;
const MAX_SCALE = 2;
const BUTTON_WIDTH = 150;
// The label's line sits 6 px from the button's top, inside its 2 px border
const LABEL_TOP = 6;
const BORDER = 2;

/**
 * Dialog styled by a resource pack: laid out in GUI pixels and scaled to fit, so its custom
 * glyphs line up like in the game.
 */
export function PixelDialog({ dialog, fonts, values, setValue, onClick, onButton }: Props) {
  const [available, setAvailable] = useState(0);
  const columns = Math.max(1, Math.min(dialog.columns, dialog.buttons.length));
  const buttonWidth = Math.max(0, ...dialog.buttons.map((button) => button.width ?? BUTTON_WIDTH));
  const width = Math.max(MIN_WIDTH, ...dialog.body.map((body) => body.width ?? 0), columns * buttonWidth + (columns - 1) * BUTTON_GAP);
  const scale = Math.min(MAX_SCALE, available / width);

  return (
    <View style={styles.root} onLayout={(event) => setAvailable(event.nativeEvent.layout.width)}>
      {scale > 0 ? (
        <>
          <McText runs={dialog.titleRuns ?? []} fonts={fonts} scale={scale} width={width} onClick={onClick} />
          {dialog.body.map((body, i) => (
            <View key={i} style={styles.body}>
              {body.item ? <ItemIcon name={body.item.name} size={32} /> : null}
              {body.runs ? <McText runs={body.runs} fonts={fonts} scale={scale} width={body.width} wrap onClick={onClick} /> : null}
            </View>
          ))}
          {dialog.inputs.map((input) => (
            <View key={input.key} style={styles.control}>
              <DialogInputField input={input} value={values[input.key]} onChange={(value) => setValue(input.key, value)} />
            </View>
          ))}
          <View style={[styles.buttons, { width: (columns * buttonWidth + (columns - 1) * BUTTON_GAP) * scale, gap: BUTTON_GAP * scale }]}>
            {dialog.buttons.map((button, i) => (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={button.label}
                onPress={() => onButton(i)}
                style={({ pressed }) => [
                  styles.button,
                  { width: (button.width ?? BUTTON_WIDTH) * scale, height: BUTTON_HEIGHT * scale },
                  pressed && styles.pressed,
                ]}
              >
                <McText
                  runs={button.runs ?? []}
                  fonts={fonts}
                  scale={scale}
                  width={button.width ?? BUTTON_WIDTH}
                  style={{ position: "absolute", left: -BORDER, top: LABEL_TOP * scale - BORDER }}
                />
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Pack UIs park unused variants far off screen
  root: { width: "100%", alignItems: "center", gap: 8, paddingVertical: 8, overflow: "hidden", backgroundColor: "rgba(16,16,16,0.95)" },
  body: { flexDirection: "row", alignItems: "center", gap: 8 },
  control: { width: "100%", maxWidth: 320 },
  buttons: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center" },
  button: { backgroundColor: "#6f6f6f", borderWidth: 2, borderColor: "#000", overflow: "hidden" },
  pressed: { borderColor: "#fff" },
});
