import { View } from "react-native";
import { Image } from "expo-image";
import iconMap from "../../generated/items/items.json";

// Synced from the desktop app (Faithful 32x textures); see sync-mobile-client-contract.
const sprite = require("../../generated/items/items.webp");
const { columns, rows, icons } = iconMap as { columns: number; rows: number; icons: Record<string, number> };

/** Whether there is an icon for an item or block name (with or without `minecraft:`). */
export const hasItemIcon = (name?: string) => !!name && icons[name.replace(/^minecraft:/, "")] !== undefined;

/** Item icon cut from the shared item sprite. */
export function ItemIcon({ name, size, label }: { name?: string; size: number; label?: string }) {
  const index = name ? icons[name.replace(/^minecraft:/, "")] : undefined;
  if (index === undefined) return null;
  return (
    <View style={{ width: size, height: size, overflow: "hidden" }} accessibilityLabel={label ?? name}>
      <Image
        source={sprite}
        contentFit="fill"
        style={{
          position: "absolute",
          width: columns * size,
          height: rows * size,
          left: -(index % columns) * size,
          top: -Math.floor(index / columns) * size,
        }}
      />
    </View>
  );
}
