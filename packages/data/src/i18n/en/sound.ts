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
  "sound.note":
    "The game stays silent until your first touch. The choice stays on this device. Every alert also shows on screen.",
  "sound.credit":
    "Music: “Underwater Exploration” by tcarisland, licensed under CC BY 4.0. Reworked for the game: low end removed, three passages looped, darker in the abyss and brighter at the APEX, danger notes, sonar and water drops added.",
  "sound.creditSource": "The original track",
  "sound.creditLicence": "The CC BY 4.0 licence",
  "gesture.sndOnPhone": "Sound on when opening, on a phone",
  "gesture.sndOffPhone": "Sound off when opening, on a phone",
  "gesture.sndOnTablet": "Sound on when opening, on a tablet",
  "gesture.sndOffTablet": "Sound off when opening, on a tablet",
  "gesture.sndOnDesktop": "Sound on when opening, on a computer",
  "gesture.sndOffDesktop": "Sound off when opening, on a computer",
  "gesture.musZero": "Music at 0%",
  "gesture.musQuarter": "Music at 1 to 25%",
  "gesture.musHalf": "Music at 26 to 50%",
  "gesture.musThreeQuarters": "Music at 51 to 75%",
  "gesture.musFull": "Music at 76 to 100%",
  "gesture.fxZero": "Effects at 0%",
  "gesture.fxQuarter": "Effects at 1 to 25%",
  "gesture.fxHalf": "Effects at 26 to 50%",
  "gesture.fxThreeQuarters": "Effects at 51 to 75%",
  "gesture.fxFull": "Effects at 76 to 100%",
  "gesture.sndCutEarly": "Sound turned off in the first 5 minutes",
  "gesture.sndCutLater": "Sound turned off after 5 minutes",
  "gesture.musCut": "Music lowered to 0",
  "gesture.fxCut": "Effects lowered to 0",
} as const satisfies Record<keyof typeof frSound, string>;
