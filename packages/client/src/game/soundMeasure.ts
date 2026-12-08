/**
 * Les mesures du son (règle C-17, ADR 0071) : des totaux, rien de personnel. Une fois par
 * ouverture, l'état des réglages ; puis chaque fois que le joueur coupe quelque chose.
 */
import { SOUND_EARLY_CUT_MS } from "@o27/data";
import type { DeviceKind, SoundGesture, TextKey } from "@o27/data";
import type { SoundSettings } from "./soundSettings";

const SOUND_STATE: Readonly<Record<DeviceKind, readonly [SoundGesture, SoundGesture]>> = {
  phone: ["sndOnPhone", "sndOffPhone"],
  tablet: ["sndOnTablet", "sndOffTablet"],
  desktop: ["sndOnDesktop", "sndOffDesktop"],
};

const MUSIC_STEPS = ["musZero", "musQuarter", "musHalf", "musThreeQuarters", "musFull"] as const;
const EFFECT_STEPS = ["fxZero", "fxQuarter", "fxHalf", "fxThreeQuarters", "fxFull"] as const;

/** La tranche d'un volume : 0 seul, puis par quarts (1 à 25 %, 26 à 50 %…). */
export function volumeStep(volume: number): 0 | 1 | 2 | 3 | 4 {
  if (volume <= 0) return 0;
  if (volume <= 0.25) return 1;
  if (volume <= 0.5) return 2;
  if (volume <= 0.75) return 3;
  return 4;
}

/** Ce qu'on note à l'ouverture du jeu, au premier geste du joueur. */
export function openingGestures(settings: SoundSettings, device: DeviceKind): SoundGesture[] {
  const [on, off] = SOUND_STATE[device];
  return [
    settings.on ? on : off,
    MUSIC_STEPS[volumeStep(settings.music)],
    EFFECT_STEPS[volumeStep(settings.effects)],
  ];
}

/** Ce qu'on note, une fois par visite, si la carte son a manqué de son (ADR 0084). */
export const HICCUP_GESTURE: Readonly<Record<DeviceKind, SoundGesture>> = {
  phone: "sndHiccupPhone",
  tablet: "sndHiccupTablet",
  desktop: "sndHiccupDesktop",
};

/** Ce qu'on note quand les réglages changent ; `heardMs` : depuis quand le jeu peut sonner. */
export function changeGestures(
  before: SoundSettings,
  after: SoundSettings,
  heardMs: number,
): SoundGesture[] {
  const found: SoundGesture[] = [];
  if (before.on && !after.on)
    found.push(heardMs < SOUND_EARLY_CUT_MS ? "sndCutEarly" : "sndCutLater");
  if (before.music > 0 && after.music <= 0) found.push("musCut");
  if (before.effects > 0 && after.effects <= 0) found.push("fxCut");
  return found;
}

/** Le nom de chaque mesure du son, sur l'écran des statistiques du gardien. */
export const SOUND_GESTURE_NAMES: Readonly<Record<SoundGesture, TextKey>> = {
  sndOnPhone: "gesture.sndOnPhone",
  sndOffPhone: "gesture.sndOffPhone",
  sndOnTablet: "gesture.sndOnTablet",
  sndOffTablet: "gesture.sndOffTablet",
  sndOnDesktop: "gesture.sndOnDesktop",
  sndOffDesktop: "gesture.sndOffDesktop",
  musZero: "gesture.musZero",
  musQuarter: "gesture.musQuarter",
  musHalf: "gesture.musHalf",
  musThreeQuarters: "gesture.musThreeQuarters",
  musFull: "gesture.musFull",
  fxZero: "gesture.fxZero",
  fxQuarter: "gesture.fxQuarter",
  fxHalf: "gesture.fxHalf",
  fxThreeQuarters: "gesture.fxThreeQuarters",
  fxFull: "gesture.fxFull",
  sndCutEarly: "gesture.sndCutEarly",
  sndCutLater: "gesture.sndCutLater",
  musCut: "gesture.musCut",
  fxCut: "gesture.fxCut",
  sndHiccupPhone: "gesture.sndHiccupPhone",
  sndHiccupTablet: "gesture.sndHiccupTablet",
  sndHiccupDesktop: "gesture.sndHiccupDesktop",
};
