/** English texts: the game's sound and its settings (ADR 0071). */
import type { frSound } from "../fr/sound";

export const enSound = {
  "menu.sound": "Sound",
  "sound.toggle": "Sound",
  "sound.on": "On",
  "sound.off": "Off",
  "sound.music": "Music",
  "sound.effects": "Effects",
  "sound.volume": "{n}%",
  "sound.note": "The game stays silent until your first touch. The choice stays on this device.",
  "sound.credit":
    "Music: “Underwater Exploration” by tcarisland, licensed under CC BY 4.0. Reworked for the game: low end removed, three passages looped, darker in the abyss and brighter at the APEX, danger notes, sonar and water drops added. For the arrival film: passages cut to the pictures, drums, pearls and bells added.",
  "sound.creditSource": "The original track",
  "sound.creditLicence": "The CC BY 4.0 licence",
} as const satisfies Record<keyof typeof frSound, string>;
