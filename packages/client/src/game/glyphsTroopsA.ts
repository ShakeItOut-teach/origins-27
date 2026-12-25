/**
 * Les silhouettes gravées des cellules filles : rangs 1 à 3 (ADR 0107, choix 8A et 13A).
 * Grille de 48, tête vers la droite (le sens du trajet) ; la gravure est ajoutée par `game/engrave`.
 */
import type { TroopId } from "@o27/data";
import { body, circle, dot, ellipse, stroke } from "./engrave";
import type { TroopDrawing } from "./troopKit";
import { S, P, f, wave, fringe, bars } from "./troopKit";

export const TROOPS_RANKS_1_TO_3 = {
  // ——— Rang 1 ———
  // Chasseuse (phagocyte) : une amibe qui referme ses deux bras autour d'une proie.
  hunter: {
    role: "frappe",
    rank: 1,
    loco: "rampe",
    pieces: [
      S(
        body(
          "M41 17.5c0 2-3 2.6-6 3.4-2.6.7-3.6 2.2-3.6 3.6s1 2.9 3.6 3.6c3 .8 6 1.4 6 3.4s-4 4.4-10 3.6c-3-.4-4.4 1.6-8.4 1.8C13 39.4 6.6 33 6.6 25.2 6.6 17 13 10.8 20.6 11.4c4 .3 5.6 2.2 9 1.8 6-.8 11.4 2.2 11.4 4.3z",
          { box: [6, 11, 42, 38], wash: "madder", hatch: { from: 52, cross: 66 }, stipple: 1.3 },
        ),
        body(circle(17.6, 24, 4.4), { wash: "madder", line: 1.4 }),
        dot(17.6, 24, 1.9),
        stroke(circle(26, 18, 1.6) + circle(25, 31, 1.3) + circle(12, 31, 1.2), 0.8),
      ),
      P("sway", [36, 24.5], body(circle(37.4, 24.5, 3.1), { wash: "verdigris", line: 1.5 })),
    ],
  },
  // Cuirassée (dinoflagellé cuirassé) : une boule de plaques, sa ceinture, son fouet qui traîne.
  armored: {
    role: "defend",
    rank: 1,
    loco: "fouet",
    isHeavy: true,
    pieces: [
      P("whip", [12.5, 26], stroke(wave([12.6, 26], [2, 31], 1.3, 4), 1.3)),
      S(
        body(
          "M38 24c0 7-5.6 12.6-13 12.6S12 31 12 24s5.6-12.6 13-12.6c4 0 7 1.4 9.4 4l3.6-1.4-1.6 3.6c1 1.8 1.6 4 1.6 6.4z",
          {
            box: [12, 11.4, 38, 36.6],
            wash: "prussian",
            hatch: { from: 54, cross: 66 },
          },
        ),
        stroke("M22.6 11.8c-2.2 8-2.2 16 0 24.4M27.6 11.8c-2.2 8-2.2 16 0 24.4", 1.3),
        stroke(
          "M13.6 18.4l5 2.4 3.4-4.4M13.4 30l5-2.4 3.6 4.4M18.6 20.8v6.8M28.8 16l4.6 4 4.2-1.6M28.8 32.4l4.6-4 4.2 1.8M33.4 20v8",
          1,
        ),
        stroke(wave([25.2, 12.6], [25.2, 35.4], 0.5, 8), 0.8),
      ),
    ],
  },
  // Rapide (flagellé) : un corps en goutte, son fouet devant qui le tire, sa tache d'œil.
  swift: {
    role: "file",
    rank: 1,
    loco: "fouet",
    pieces: [
      S(
        body("M3 26c4-5 11-8.6 18-8.6 5 0 9 3 9 7s-4 7-9 7c-7 0-14-1.6-18-5.4z", {
          box: [3, 17, 30, 32],
          wash: "verdigris",
          hatch: { from: 54 },
          stipple: 0.9,
        }),
        stroke(
          "M9 22.4c2.6 2.6 3.4 5.4 3.4 7.6M15 19.4c2.6 3.6 3.4 7.4 3 11.6M21 17.8c2.2 4 3 8.6 2 13.4",
          0.8,
        ),
        body(circle(26.6, 21.4, 1.8), { wash: "madder", line: 1.2 }),
      ),
      P("whip", [30, 23.4], stroke("M30 23.4c3-1 4-4.6 7-4.6s3 4.2 6 4.2 3-3.6 4.4-5", 1.4)),
    ],
  },

  // ——— Rang 2 ———
  // Venimeuse (dinoflagellé à cornes) : une corne devant, deux derrière, sa ceinture.
  toxic: {
    role: "frappe",
    rank: 2,
    loco: "fouet",
    pieces: [
      P("whip", [15.6, 25], stroke(wave([15.6, 25], [7, 25.6], 1, 4), 1.1)),
      S(
        body(
          "M46 22.2L31.6 20.8C30 16.6 26.6 14.6 22.8 14.8 20 15 17.8 16 16.2 17.6L3.6 8.6 14.4 20.6C13.8 23 14 25.6 15 28L5 40.6 18 30.8C20 32.6 22.6 33.4 25.4 33 29 32.4 31.2 29 31.6 23.6z",
          { box: [4, 9, 46, 40], wash: "madder", hatch: { from: 50, cross: 62 }, stipple: 0.8 },
        ),
        stroke("M21.6 15.2c-1.8 6-1.8 12 0 17.8M25.6 14.9c-1.8 6-1.8 12.2 0 18", 1.2),
        stroke(wave([23.6, 15.6], [23.6, 32.6], 0.4, 6), 0.8),
      ),
    ],
  },
  // Gardienne (macrophage) : un grand dôme posé, son bord plissé, son noyau en haricot.
  guardian: {
    role: "defend",
    rank: 2,
    loco: "rampe",
    pieces: [
      S(
        body(
          "M4 37c0-3 1-6 3-9-2-2-1-5 1-5 1-4 4-7 8-8 0-3 3-4 5-3 2-2 6-2 8 0 2-1 5 0 5 3 4 1 7 4 8 8 2 0 3 3 1 5 2 3 3 6 3 9z",
          { box: [4, 12, 46, 37], wash: "prussian", hatch: { from: 56, cross: 70 }, stipple: 1.4 },
        ),
        body(
          "M17.6 27.4c0-4 3-6.4 6.4-6.4s6.4 2.4 6.4 6.4c0 2-1.2 3.2-3 3.2-1.4 0-2.2-1-3.4-1s-2 1-3.4 1c-1.8 0-3-1.2-3-3.2z",
          {
            wash: "prussian",
            hatch: { from: 52 },
            line: 1.6,
          },
        ),
        stroke(
          circle(12, 30.8, 1.6) +
            circle(34.4, 32.4, 1.3) +
            circle(37, 25.4, 1.1) +
            circle(17.6, 19.4, 1),
          0.9,
        ),
        stroke("M2 37.4h44", 1.6),
      ),
      P(
        "ripple",
        [25, 12],
        stroke(
          "M21 12.2l-1.4-3.4M29 12.2l1.4-3.4M15.6 15.2l-2.6-2.8M34.4 15.2l2.6-2.8M25 11l0-3.4",
          1.2,
        ),
      ),
    ],
  },
  // Éclaireuse (trypanosome) : un corps effilé en S, sa membrane qui ondule, son fouet devant.
  scout: {
    role: "file",
    rank: 2,
    loco: "ondule",
    pieces: [
      S(
        body(
          "M4 31.6C8 25.6 13 23 18 23.6 23 24.2 27 24 31 20.8 33 19.2 35 17.6 38.6 17 36.8 20.8 34.4 24 31.2 26.8 27 30.4 22 31.4 17.4 30.6 12.4 29.8 8 30.4 4 31.6z",
          {
            box: [4, 17, 38.6, 31.6],
            wash: "verdigris",
            hatch: { from: 56 },
            stipple: 1,
          },
        ),
        dot(20.6, 27.4, 1.7),
        dot(10.6, 28.6, 1.1),
        stroke("M38.4 18.2c2.4-1 3-3 5-3.2s2.4 1.4 4 .4", 1.3),
      ),
      P(
        "ripple",
        [22, 22],
        stroke("M7 26.6c1.6-3 3.4-.6 5-3.2s3.6.4 5-2.4 3.6.6 5-1.8 3.4 0 5-2.6 3-.4 4.8-3", 1.1),
      ),
    ],
  },
  // Porteuse (noctiluque) : un ballon plein, trois grains dedans, son tentacule.
  carrier: {
    role: "porte",
    rank: 2,
    loco: "derive",
    pieces: [
      P("sway", [20, 35], stroke("M20.4 34.6c-1.4 3 1 5 0 7.4s-3 3-2.2 5", 1.9)),
      S(
        body(circle(25, 21, 15), {
          box: [10, 6, 40, 36],
          wash: "gamboge",
          hatch: { from: 56, cross: 70 },
          stipple: 1.1,
        }),
        stroke("M24 29l-6-12M24 29l3-14M24 29l10-8M24 29l12 2", 0.7, { dash: "1 1.6" }),
        stroke("M19.6 33.8c2-3 6-3.2 8.4-1", 1.3),
        body(circle(31, 15.6, 2.1), { wash: "gamboge", line: 1.2 }),
        body(circle(17, 20, 2.1), { wash: "gamboge", line: 1.2 }),
        body(circle(33.4, 25, 2.1), { wash: "gamboge", line: 1.2 }),
      ),
    ],
  },

  // ——— Rang 3 ———
  // Dévoreuse (rotifère) : un corps en vase, sa couronne de cils, ses mâchoires, son pied.
  rotifer: {
    role: "frappe",
    rank: 3,
    loco: "cils",
    pieces: [
      S(
        body("M2.6 24.4c0-1.6 2.6-2.6 6.4-2.6v5.2c-3.8 0-6.4-1-6.4-2.6z", { line: 1.6 }),
        body(
          "M9 22.6c4-.6 8-2.6 12-5.4 4-2.8 9-3.6 13-2.6v19.8c-4 1-9 .2-13-2.6-4-2.8-8-4.8-12-5.4z",
          {
            box: [9, 14, 34, 35],
            wash: "madder",
            hatch: { from: 52, cross: 64 },
            stipple: 1,
          },
        ),
        stroke("M24 21.4l3.4 2.6-3.4 2.6M29.4 21.4l-3.4 2.6 3.4 2.6", 1.4),
        dot(31.4, 19.6, 1),
        dot(31.4, 28.4, 1),
      ),
      P(
        "beat",
        [37, 24],
        body(ellipse(36, 18.4, 3, 4.6), { line: 1.6 }),
        body(ellipse(36, 29.6, 3, 4.6), { line: 1.6 }),
        stroke(
          fringe([36, 18.4, 3.2, 4.8], [-90, 70], 20, 3) +
            fringe([36, 29.6, 3.2, 4.8], [-70, 90], 20, 3),
          1,
        ),
      ),
    ],
  },
  // Blindée (tardigrade) : un corps dodu en anneaux, quatre pattes griffues.
  tardigrade: {
    role: "defend",
    rank: 3,
    loco: "marche",
    pieces: [
      ...[10, 18, 26, 34].map((x, i) =>
        P(
          i % 2 === 0 ? "legA" : "legB",
          [x + 2, 30],
          body(`M${f(x)} 29.6h4.6l-.4 5.4h-3.8z`, { line: 1.6 }),
          stroke(`M${f(x + 0.4)} 35l-1.6 1.8M${f(x + 2.2)} 35v2.4M${f(x + 3.8)} 35l1.4 1.8`, 1),
        ),
      ),
      S(
        body(
          "M6 24c0-6 6-10 15-10.4 7-.3 12 .4 16 2.4 4 2 6 4.6 6 7.6 0 3.4-3 5.4-7 6.4-5 1.2-11 1.4-17 1.2C11 31 6 29 6 24z",
          {
            box: [6, 13.6, 43, 31.2],
            wash: "prussian",
            hatch: { from: 52, cross: 66 },
            stipple: 1.4,
          },
        ),
        stroke(
          "M15 14.8c-1.2 5-1.2 11 0 16M23 13.8c-1.2 5.4-1.2 11.6 0 17.4M31 14.4c-1.2 5-1.2 11 0 16.4",
          1,
        ),
        dot(39, 20.4, 1.2),
        stroke("M43 23.4h-2", 1.2),
      ),
    ],
  },
  // Flèche (copépode) : un corps en goutte, ses longues antennes rabattues, sa queue fourchue.
  copepod: {
    role: "file",
    rank: 3,
    loco: "bonds",
    pieces: [
      P("kick", [29, 30.6], stroke("M24 30.2l-3.4 5M28.4 30.8l-3.4 5M32.8 30.4l-3.4 5", 1.3)),
      S(
        stroke("M17 24h-8.6", 2.4),
        stroke("M8.4 24l-5-3.4M8.4 24l-5 3.4M8.4 24H2", 1),
        body("M16 24c3-4 9-7 16-7 6 0 10 3 10 7s-4 7-10 7c-7 0-13-3-16-7z", {
          box: [16, 17, 42, 31],
          wash: "verdigris",
          hatch: { from: 56 },
          stipple: 0.8,
        }),
        stroke(bars([24, 30, 36], 17.6, 30.4, 1), 0.9),
        body(circle(38.6, 21.6, 1.7), { wash: "madder", line: 1.1 }),
      ),
      P(
        "sway",
        [40, 19],
        stroke("M40 19C34 13 24 9.4 8 9.4M38.6 19.6C33.6 15.4 26.6 12.6 16 11.6", 1.3),
      ),
    ],
  },
  // Citerne (salpe) : un tonneau ouvert aux deux bouts, cerclé de muscles, qui chasse l'eau.
  salp: {
    role: "porte",
    rank: 3,
    loco: "bonds",
    pieces: [
      P("kick", [5, 24], stroke("M4.6 20.4H1.4M4 24H.6M4.6 27.6H1.4", 1.2, { dash: "1.4 1.2" })),
      S(
        body(
          "M8 14c4 1.4 9 2 16 2s12-.6 16-2c2 3 3 6.4 3 10s-1 7-3 10c-4-1.4-9-2-16-2s-12 .6-16 2c-2-3-3-6.4-3-10s1-7 3-10z",
          {
            box: [5, 14, 43, 34],
            wash: "gamboge",
            hatch: { from: 58 },
            stipple: 0.5,
          },
        ),
        stroke(bars([15, 21, 27, 33], 15.6, 32.4, 1.4), 1.5),
        stroke(ellipse(8.2, 24, 1.8, 7), 1.1),
        stroke(ellipse(39.8, 24, 1.8, 7), 1.1),
        body(circle(36, 28.4, 2.5), { wash: "madder", line: 1.2 }),
      ),
    ],
  },
} satisfies Partial<Record<TroopId, TroopDrawing>>;
