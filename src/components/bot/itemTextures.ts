import textures from "../../generated/inventory-textures.json";

const textureMap = textures as Record<string, string>;
const textureSourceCache = new Map<string, { uri: string }>();

/** Texture URL for an item or block name, with or without `minecraft:`. */
export function getTextureSource(name?: string): { uri: string } | undefined {
  if (!name) return undefined;
  const key = name.replace(/^minecraft:/, "");
  const uri = textureMap[key];
  if (!uri) return undefined;
  let source = textureSourceCache.get(key);
  if (!source) {
    source = { uri };
    textureSourceCache.set(key, source);
  }
  return source;
}
