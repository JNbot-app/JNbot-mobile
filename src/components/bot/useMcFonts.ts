// Fonts for McText: the vanilla font (Minecraftia) and resource pack glyph textures, which
// load from the bot on demand and stay cached for every dialog that uses them.
import { useEffect, useMemo, useState } from "react";
import * as Font from "expo-font";
import { vanillaCharWidth, type McGlyphs } from "../../generated/client-contract/mcText";

export type PackTexture = { uri: string; width: number; height: number };

export type McFonts = {
  glyphs?: McGlyphs;
  textures: Map<string, PackTexture>;
  charWidth: (ch: string) => number;
};

/** Requests PNG data URIs of glyph textures from the bot (`promptTextures`). */
export type TextureRequest = (keys: string[]) => Promise<Record<string, string | null> | undefined>;

export const MC_FONT = "Minecraftia";
let fontReady: Promise<unknown> | null = null;
const textures = new Map<string, Promise<PackTexture | null>>();
const loaded = new Map<string, PackTexture>();

/** Size from the PNG header of a base64 data URI. */
function pngSize(uri: string) {
  const head = atob(uri.slice(uri.indexOf(",") + 1, uri.indexOf(",") + 33));
  const read = (at: number) =>
    ((head.charCodeAt(at) << 24) | (head.charCodeAt(at + 1) << 16) | (head.charCodeAt(at + 2) << 8) | head.charCodeAt(at + 3)) >>> 0;
  return { width: read(16), height: read(20) };
}

function loadTextures(request: TextureRequest, keys: string[]) {
  const missing = keys.filter((key) => !textures.has(key));
  if (missing.length) {
    const uris = request(missing).catch(() => undefined);
    for (const key of missing)
      textures.set(
        key,
        uris.then((all) => {
          const uri = all?.[key];
          const texture = uri ? { uri, ...pngSize(uri) } : null;
          if (texture) loaded.set(key, texture);
          else textures.delete(key); // Retry with the next dialog
          return texture;
        }),
      );
  }
  return Promise.all(keys.map((key) => textures.get(key)));
}

/** Fonts once Minecraftia and the glyph textures are loaded, else null. */
export function useMcFonts(request: TextureRequest, glyphs?: McGlyphs): McFonts | null {
  const [fonts, setFonts] = useState<McFonts | null>(null);
  // Prompts arrive as new objects on every inventory update
  const signature = useMemo(() => JSON.stringify(glyphs ?? null), [glyphs]);

  useEffect(() => {
    const glyphs = JSON.parse(signature) as McGlyphs | null;
    let active = true;
    const keys = [
      ...new Set(
        Object.values(glyphs ?? {}).flatMap((font) => Object.values(font).flatMap((glyph) => ("t" in glyph ? [glyph.t] : []))),
      ),
    ];
    fontReady ??= Font.loadAsync({ [MC_FONT]: require("../../../assets/fonts/Minecraftia-Regular.ttf") }).catch(() => {});
    void Promise.all([fontReady, loadTextures(request, keys)]).then(() => {
      if (active) setFonts({ glyphs: glyphs ?? undefined, textures: loaded, charWidth: vanillaCharWidth });
    });
    return () => {
      active = false;
    };
    // The request function changes identity on re-render; textures don't depend on it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  return fonts;
}
