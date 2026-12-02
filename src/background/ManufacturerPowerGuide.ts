export type ManufacturerPowerGuide = {
  name: string;
  instruction: string;
  confirmAction: string;
  done: string;
};

const VIVO_GUIDE: ManufacturerPowerGuide = {
  name: "Vivo / iQOO",
  instruction: "In Background power control, choose “Don’t restrict background power usage” for JNbot.",
  confirmAction: "I selected Don’t restrict",
  done: "You confirmed “Don’t restrict background power usage”",
};

const XIAOMI_GUIDE: ManufacturerPowerGuide = {
  name: "Xiaomi / Redmi / POCO",
  instruction: "In JNbot’s app info, turn on Autostart and set Battery saver to “No restrictions” so Wi‑Fi stays connected.",
  confirmAction: "I set No restrictions",
  done: "You confirmed Autostart and “No restrictions”",
};

export function getManufacturerPowerGuide(manufacturer = ""): ManufacturerPowerGuide {
  return /xiaomi|redmi|poco/.test(manufacturer) ? XIAOMI_GUIDE : VIVO_GUIDE;
}
