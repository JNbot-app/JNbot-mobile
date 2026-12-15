import React, { useMemo } from "react";
import { PixelRatio, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { Image } from "expo-image";
import {
  LINE_HEIGHT,
  layoutText,
  lineLeft,
  type GlyphPiece,
  type McRun,
  type Piece,
  type TextPiece,
} from "../../generated/client-contract/mcText";
import { MC_FONT, type McFonts } from "./useMcFonts";

type Click = NonNullable<McRun["click"]>;

type Props = {
  runs: McRun[];
  fonts: McFonts;
  /** Screen points per GUI pixel */
  scale: number;
  /** Width in GUI pixels the lines are centred in; the widest line when missing */
  width?: number;
  /** Wrap lines wider than `width` */
  wrap?: boolean;
  onClick?: (click: Click) => void;
  style?: StyleProp<ViewStyle>;
};

const WHITE = "#FFFFFF";
/** Rounds to a whole device pixel: whole points leave visible seams on 2x/3x screens. */
const snap = PixelRatio.roundToNearestPixel;

/** Vanilla's shadow: the text colour at a quarter brightness. */
function shadowOf(run: McRun) {
  if (run.shadow !== undefined) return run.shadow;
  const rgb = parseInt((run.color ?? WHITE).slice(1), 16);
  const quarter = (shift: number) => ((rgb >> shift) & 0xfc) >> 2;
  return `rgb(${quarter(16)}, ${quarter(8)}, ${quarter(0)})`;
}

/** Words of a text piece with their x offsets: vanilla spaces are 4 pixels, Minecraftia's 2. */
function words(piece: TextPiece, charWidth: (ch: string) => number) {
  const bold = piece.run.bold ? 1 : 0;
  const out: { text: string; x: number }[] = [];
  let x = 0;
  for (const word of piece.text.split(" ")) {
    if (word) out.push({ text: word, x });
    for (const ch of word) x += charWidth(ch) + bold;
    x += 4 + bold;
  }
  return out;
}

function TextGlyphs({ piece, left, top, s, fonts }: { piece: TextPiece; left: number; top: number; s: number; fonts: McFonts }) {
  const { run } = piece;
  const color = run.color ?? WHITE;
  const shadow = shadowOf(run);
  // Minecraftia: 8 font pixels per em; its glyphs start 2 pixels below the top of its line box
  const px = (s * piece.height) / 8;
  const style: TextStyle = {
    position: "absolute",
    top: snap((top + 7 - piece.ascent) * s - 2 * px),
    fontFamily: MC_FONT,
    fontSize: 8 * px,
    includeFontPadding: false,
    letterSpacing: run.bold ? s : 0,
    color,
    fontStyle: run.italic ? "italic" : "normal",
    textDecorationLine:
      run.underlined && run.strikethrough ? "underline line-through" : run.underlined ? "underline" : run.strikethrough ? "line-through" : "none",
    ...(shadow && { textShadowColor: shadow, textShadowOffset: { width: s, height: s }, textShadowRadius: 0.01 }),
  };
  return (
    <>
      {words(piece, fonts.charWidth).map(({ text, x }) => {
        const at = snap((left + x) * s);
        return (
          <React.Fragment key={x}>
            <Text style={[style, { left: at }]}>{text}</Text>
            {/* Bold draws every character again one pixel to the right */}
            {run.bold ? <Text style={[style, { left: at + s, textShadowColor: "transparent" }]}>{text}</Text> : null}
          </React.Fragment>
        );
      })}
    </>
  );
}

/** Edges snap to device pixels, so glyphs that meet leave no seams at fractional scales. */
function GlyphSprite({ piece, left, top, s, fonts }: { piece: GlyphPiece; left: number; top: number; s: number; fonts: McFonts }) {
  const { glyph, run } = piece;
  const texture = fonts.textures.get(glyph.t);
  if (!texture) return null;
  const k = (s * glyph.height) / glyph.h;
  const x = snap(left * s);
  const y = snap((top + 7 - glyph.ascent) * s);
  // The game multiplies glyph textures by the text colour; on the usual white glyphs a tint matches
  const tint = run.color && run.color !== WHITE ? run.color : undefined;
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: snap((left + piece.width) * s) - x,
        height: snap((top + 7 - glyph.ascent + glyph.height) * s) - y,
        overflow: "hidden",
      }}
    >
      <Image
        source={{ uri: texture.uri }}
        tintColor={tint}
        style={{ position: "absolute", left: -glyph.x * k, top: -glyph.y * k, width: texture.width * k, height: texture.height * k }}
      />
    </View>
  );
}

/** Text drawn like the game does, including resource pack glyphs and their spacing. */
export function McText({ runs, fonts, scale: s, width, wrap, onClick, style }: Props) {
  const lines = useMemo(
    () => layoutText(runs, fonts.glyphs, wrap ? width : undefined, fonts.charWidth),
    [runs, fonts, wrap, width],
  );
  const boxWidth = width ?? Math.max(0, ...lines.map((line) => line.width));

  const renderPiece = (piece: Piece, left: number, top: number, key: number) => {
    const click = onClick && piece.run.click;
    const content =
      piece.kind === "text" ? (
        <TextGlyphs key={key} piece={piece} left={left + piece.x} top={top} s={s} fonts={fonts} />
      ) : (
        <GlyphSprite key={key} piece={piece} left={left + piece.x} top={top} s={s} fonts={fonts} />
      );
    if (!click) return content;
    const { ascent, height } = piece.kind === "text" ? piece : piece.glyph;
    return (
      <React.Fragment key={key}>
        {content}
        <Pressable
          accessibilityRole="button"
          onPress={() => onClick(click)}
          style={{
            position: "absolute",
            left: (left + piece.x) * s,
            top: (top + 7 - ascent) * s,
            width: piece.width * s,
            height: height * s,
          }}
        />
      </React.Fragment>
    );
  };

  return (
    <View style={[styles.root, { width: boxWidth * s, height: Math.max(1, lines.length) * LINE_HEIGHT * s }, style]}>
      {lines.flatMap((line, i) => {
        const left = lineLeft(boxWidth, line.width);
        return line.pieces.map((piece, j) => renderPiece(piece, left, i * LINE_HEIGHT, i * 10000 + j));
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: "relative" },
});
