/**
 * Les noms des boutons du haut de l'écran et des repères (ADR 0089, 0098), dessinés au trait par
 * `ui/LineIcon.tsx` (ADR 0138) ; et la seule gravure d'interface qui reste : le cadenas de ce qui
 * est fermé (G-07). Grille de 48 points ; la gravure est ajoutée par `game/engrave`.
 */
import type { Layer } from "./engrave";
import { body, dot, stroke } from "./engrave";

export type ScreenGlyph =
  "account" | "day" | "help" | "alert" | "tuto" | "events" | "close" | "lock";

export const SCREEN_GLYPHS: { readonly lock: readonly Layer[] } = {
  // Fermé, pas encore ouvert (charte, G-07) : le cadenas gravé, son anse et sa serrure.
  lock: [
    stroke("M15 22v-6a9 9 0 0 1 18 0v6", 3.4),
    body("M9 21h30v22H9z", { wash: "soft", hatch: { from: 56, cross: 70 } }),
    dot(24, 30, 2.8),
    stroke("M24 31v6", 2.6),
  ],
};
