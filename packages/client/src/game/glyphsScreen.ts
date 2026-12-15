/**
 * Les icônes gravées du haut de l'écran et de la colonne des repères (ADR 0089) : elles
 * remplacent les mots « Jour » et « ? ». La langue et les mots du jeu sont dans « Ma partie »
 * (ADR 0098). Grille de 48 points ; la gravure est ajoutée par `game/engrave`.
 */
import type { Layer } from "./engrave";
import { beads, blot, body, circle, dot, ellipse, spokes, star, stroke } from "./engrave";

export type ScreenGlyph =
  "account" | "day" | "help" | "alert" | "tuto" | "events" | "close" | "lock";

const BUOY_BANDS = [45, 135, 225, 315];
const DEG = Math.PI / 180;
const at = (r: number, a: number): string =>
  `${String(Math.round((24 + r * Math.cos(a * DEG)) * 100) / 100)} ${String(Math.round((24 + r * Math.sin(a * DEG)) * 100) / 100)}`;

/** Une bande de la bouée, entre deux angles, de l'anneau intérieur à l'extérieur. */
const band = (a: number): string =>
  `M${at(8.2, a - 16)}L${at(17.4, a - 16)}A17.4 17.4 0 0 1 ${at(17.4, a + 16)}L${at(8.2, a + 16)}A8.2 8.2 0 0 0 ${at(8.2, a - 16)}z`;

/** Les rayons ondulés du soleil, entre ses rayons droits. */
const wavyRays = Array.from({ length: 8 }, (_, i) => {
  const a = i * 45 + 22.5;
  const side = (r: number, s: number): string => {
    const x = 24 + r * Math.cos(a * DEG) + s * Math.cos((a + 90) * DEG);
    const y = 24 + r * Math.sin(a * DEG) + s * Math.sin((a + 90) * DEG);
    return `${String(Math.round(x * 100) / 100)} ${String(Math.round(y * 100) / 100)}`;
  };
  return `M${side(12.6, 0)}Q${side(14.6, 1.6)} ${side(16.4, 0)}T${side(20, 0)}`;
}).join("");

const CALENDAR_DOTS = [
  [11, 22],
  [16, 22],
  [32, 22],
  [37, 22],
  [11, 27],
  [37, 27],
  [11, 32],
  [37, 32],
  [11, 37],
  [16, 37],
  [32, 37],
  [37, 37],
]
  .map(([x, y]) => `M${String(x)} ${String(y)}h.01`)
  .join("");

export const SCREEN_GLYPHS: Readonly<Record<ScreenGlyph, readonly Layer[]>> = {
  // Ma partie : votre portrait, en camée cerclé de perles.
  account: [
    body(ellipse(24, 24, 16, 19.6), { wash: "soft", hatch: { from: 64, cross: 76 } }),
    stroke(ellipse(24, 24, 12.6, 16.2), 1, { fill: "paper" }),
    stroke(beads(24, 24, 14.3, 17.9, 28), 1.6),
    body("M14.6 37.4c.8-6.4 4.4-9.4 9.4-9.4s8.6 3 9.4 9.4c-2.6 2-6 3-9.4 3s-6.8-1-9.4-3z", {
      hatch: { from: 0, cross: 64 },
      line: 1.7,
    }),
    body(circle(24, 19.6, 5.4), { hatch: { from: 0, cross: 46 }, line: 1.7 }),
  ],

  // Le jour de la saison : le soleil gravé, ses rayons droits et ondulés.
  day: [
    stroke(spokes([24, 24], 12.6, 21.6, 45), 2),
    stroke(wavyRays, 1.2),
    body(circle(24, 24, 10), {
      box: [14, 14, 34, 34],
      wash: "gamboge",
      hatch: { from: 52, cross: 62 },
      stipple: 3.2,
    }),
  ],

  // L'aide : la bouée et sa corde, on vous tire d'affaire.
  help: [
    body(`${circle(24, 24, 17.4)}${circle(24, 24, 8.2)}`, {
      holed: true,
      wash: "soft",
      hatch: { from: 50, cross: 64 },
    }),
    ...BUOY_BANDS.map((a) => blot(band(a), "madder")),
    stroke(
      BUOY_BANDS.flatMap((a) => [a - 16, a + 16])
        .map((a) => `M${at(8.2, a)}L${at(17.4, a)}`)
        .join(""),
      1.3,
    ),
    stroke(
      "M19.4 4.4c3-1.4 6.2-1.4 9.2 0M43.6 19.4c1.4 3 1.4 6.2 0 9.2M28.6 43.6c-3 1.4-6.2 1.4-9.2 0M4.4 28.6c-1.4-3-1.4-6.2 0-9.2",
      1.5,
      { dash: "2.2 1.2" },
    ),
  ],

  // Les alertes : le triangle, son point d'exclamation.
  alert: [
    body("M24 3.6l20.6 37H3.4z", { wash: "madder", hatch: { from: 58, cross: 72 } }),
    stroke("M24 11.4l14 25.2H10z", 1, { fill: "paper" }),
    stroke("M24 17.6v10", 3.6),
    dot(24, 32.4, 2.1),
  ],

  // Le tuto : la main des vieux livres (☞), qui montre le geste.
  tuto: [
    body("M3.4 17.6h8.4v19H3.4z", { wash: "prussian", hatch: { from: 0, cross: 36 }, line: 2 }),
    stroke(
      "M11.8 17.6c1 .8 1 1.6 0 2.4 1 .8 1 1.6 0 2.4 1 .8 1 1.6 0 2.4 1 .8 1 1.6 0 2.4 1 .8 1 1.6 0 2.4 1 .8 1 1.6 0 2.4 1 .8 1 1.6 0 2.4 1 .8 1 1.6 0 2.4",
      1,
    ),
    body(
      "M12.6 20.4c3-1.8 6-2.6 9-2.8l18.8-.2c2.1 0 3.6 1.3 3.6 3s-1.5 3-3.6 3H27.6c.7.6 1.1 1.5 1.1 2.5 0 1.7-1.3 2.8-3 2.8.9.6 1.3 1.5 1.3 2.5 0 1.6-1.3 2.8-3 2.8.7.5 1 1.3 1 2.1 0 1.7-1.5 2.8-3.2 2.8h-4c-2.4 0-4.6-.8-6.2-2.2z",
      { wash: "soft", hatch: { from: 54, cross: 64 } },
    ),
    stroke("M27.6 24.4h-4.4M25.8 29.6h-4.2M24 34.8h-3.8", 1.2),
    stroke("M20.4 18c-1.8-2.4-1-5.2 1.2-6 1.6-.6 2.8.2 3.2 1.6l1.4 4.2", 1.7, { fill: "paper" }),
    stroke("M41 18.6c-1 .5-1.4 1.4-1.4 2.4", 1),
  ],

  // Les événements du calendrier : la page, ses anneaux, l'étoile du prochain.
  events: [
    body("M6.6 10h34.8v32.4H6.6z", { wash: "gamboge", hatch: { from: 66, cross: 78 } }),
    body("M6.6 10h34.8v7.4H6.6z", { hatch: { from: 0, cross: 30 }, line: 2.2 }),
    stroke("M15 5.4v8.4M33 5.4v8.4", 2.6),
    stroke(CALENDAR_DOTS, 2),
    body(star([24, 29.4], 7.6, 3.2), { wash: "gamboge", line: 1.6 }),
  ],

  // Fermé, pas encore ouvert (charte, G-07) : le cadenas gravé, son anse et sa serrure.
  lock: [
    stroke("M15 22v-6a9 9 0 0 1 18 0v6", 3.4),
    body("M9 21h30v22H9z", { wash: "soft", hatch: { from: 56, cross: 70 } }),
    dot(24, 30, 2.8),
    stroke("M24 31v6", 2.6),
  ],

  // Fermer une fenêtre (charte, G-17) : la croix gravée, deux barres croisées.
  close: [
    body(
      "M24 19.76L34.88 8.88L39.12 13.12L28.24 24L39.12 34.88L34.88 39.12L24 28.24L13.12 39.12L8.88 34.88L19.76 24L8.88 13.12L13.12 8.88z",
      { wash: "soft", hatch: { from: 52, cross: 64 } },
    ),
  ],
};
