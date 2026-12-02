import React from "react";
import { Ionicons } from "@expo/vector-icons";
import {
  isHexColor,
  UI_TONES,
  type UiIcon,
  type UiPropValue,
  type UiTone,
} from "../../../generated/client-contract/uiExtension";
import { colors } from "../../../theme/theme";

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

const ICONS: Record<UiIcon, IoniconName> = {
  trophy: "trophy-outline",
  star: "star-outline",
  crown: "ribbon-outline",
  fire: "flame-outline",
  bolt: "flash-outline",
  heart: "heart-outline",
  clock: "time-outline",
  calendar: "calendar-outline",
  money: "cash-outline",
  gem: "diamond-outline",
  sword: "locate-outline",
  shield: "shield-outline",
  user: "person-outline",
  team: "people-outline",
  chart: "stats-chart-outline",
  rise: "trending-up-outline",
  fall: "trending-down-outline",
  check: "checkmark",
  close: "close",
  warning: "alert-circle-outline",
  info: "information-circle-outline",
  reload: "refresh",
  play: "play-outline",
  stop: "stop-outline",
  settings: "settings-outline",
  link: "link-outline",
  copy: "copy-outline",
  search: "search-outline",
  home: "home-outline",
  global: "globe-outline",
  message: "chatbubble-outline",
  gift: "gift-outline",
  lock: "lock-closed-outline",
  key: "key-outline",
};

export function icon(name: unknown, color: string, size = 16) {
  const glyph = typeof name === "string" ? ICONS[name as UiIcon] : undefined;
  return glyph ? <Ionicons name={glyph} size={size} color={color} /> : null;
}

const TONES = new Set<string>(UI_TONES);

/**
 * Theme color for a tone. The mobile themes have semantic colors only, so the
 * named colors map onto the closest one and follow every theme.
 */
export function toneColor(value: unknown): string | undefined {
  if (isHexColor(value)) return value;
  if (typeof value !== "string" || !TONES.has(value)) return undefined;
  switch (value as UiTone) {
    case "success":
    case "green":
      return colors.success;
    case "warning":
    case "gold":
    case "orange":
      return colors.warning;
    case "danger":
    case "red":
      return colors.danger;
    case "info":
    case "blue":
    case "cyan":
      return colors.info;
    case "purple":
    case "magenta":
      return colors.accent;
    case "gray":
      return colors.textMuted;
  }
}

/** Soft background matching `toneColor`. */
export function toneBackground(value: unknown): string {
  if (isHexColor(value)) return colors.surfaceAlt;
  switch (toneColor(value)) {
    case colors.success: return colors.successSoft;
    case colors.warning: return colors.warningSoft;
    case colors.danger: return colors.dangerSoft;
    case colors.info: return colors.infoSoft;
    case colors.accent: return colors.primarySoft;
    default: return colors.surfaceAlt;
  }
}

type PropRecord = Record<string, UiPropValue | undefined>;

export const records = (value: UiPropValue | undefined): PropRecord[] =>
  Array.isArray(value)
    ? (value.filter((item) => !!item && typeof item === "object" && !Array.isArray(item)) as PropRecord[])
    : [];

export const str = (value: unknown, fallback = ""): string =>
  typeof value === "string" ? value : typeof value === "number" ? String(value) : fallback;

export const num = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

export const GAP: Record<string, number> = { none: 0, small: 8, middle: 12, large: 20 };
export const gapOf = (value: unknown) => num(value) ?? GAP[str(value)] ?? GAP.small;

export type Option = { label: string; value: string | number };
export const options = (value: UiPropValue | undefined): Option[] =>
  (Array.isArray(value) ? value : []).flatMap((option) => {
    if (typeof option === "string" || typeof option === "number") return [{ label: String(option), value: option }];
    if (!option || typeof option !== "object" || Array.isArray(option)) return [];
    const { value: raw, label } = option as PropRecord;
    if (typeof raw !== "string" && typeof raw !== "number") return [];
    return [{ label: str(label, String(raw)), value: raw }];
  });
