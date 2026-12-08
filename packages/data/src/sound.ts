/**
 * Le son du jeu (ADR 0071) : les réglages de départ, et ce qu'on en mesure (règle C-17).
 * Tout le son est fabriqué par le navigateur : aucun fichier, aucune licence.
 */

/**
 * Les réglages d'un appareil neuf : le son activé, la musique douce (15 %, ADR 0072), les
 * effets à 60 % comme dans l'ancien jeu. Le propriétaire a choisi « Musique et effets » dès la
 * première partie.
 */
export const SOUND_DEFAULTS = { on: true, music: 0.15, effects: 0.6 } as const;

/**
 * Les mesures du son, sans rien de personnel. Une fois par ouverture du jeu, au premier geste :
 * le son activé ou coupé, par sorte d'appareil, et la tranche de chaque volume. Puis, quand le
 * joueur les fait : couper le son (dans les cinq premières minutes ou plus tard), couper la
 * musique, couper les effets. Enfin, une fois par visite, si la carte son a manqué de son (le
 * grésillement, ADR 0084), par sorte d'appareil.
 */
export const SOUND_GESTURES = [
  "sndOnPhone",
  "sndOffPhone",
  "sndOnTablet",
  "sndOffTablet",
  "sndOnDesktop",
  "sndOffDesktop",
  "musZero",
  "musQuarter",
  "musHalf",
  "musThreeQuarters",
  "musFull",
  "fxZero",
  "fxQuarter",
  "fxHalf",
  "fxThreeQuarters",
  "fxFull",
  "sndCutEarly",
  "sndCutLater",
  "musCut",
  "fxCut",
  "sndHiccupPhone",
  "sndHiccupTablet",
  "sndHiccupDesktop",
] as const;
export type SoundGesture = (typeof SOUND_GESTURES)[number];

/** Couper le son avant ce délai après le premier geste compte comme « tôt ». */
export const SOUND_EARLY_CUT_MS = 5 * 60_000;
