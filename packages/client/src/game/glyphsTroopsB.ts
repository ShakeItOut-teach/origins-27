/**
 * Les silhouettes gravées des cellules filles : rangs 4 et 5 (ADR 0107, choix 8A et 13A).
 * Grille de 48, tête vers la droite (le sens du trajet) ; la gravure est ajoutée par `game/engrave`.
 */
import type { TroopId } from "@o27/data";
import { body, circle, dot, ellipse, leaf, stroke } from "./engrave";
import type { TroopDrawing } from "./troopKit";
import { S, P, flip, bars } from "./troopKit";

export const TROOPS_RANKS_4_AND_5 = {
  // ——— Rang 4 ———
  // Sagittaire (chétognathe) : un corps en flèche, ses crochets à la tête, ses ailerons.
  chaetognath: {
    role: "frappe",
    rank: 4,
    loco: "bonds",
    pieces: [
      S(
        body("M7.4 24L2.6 19v10z", { line: 1.4 }),
        body("M13 23l6.4-5.4 7 5z", { wash: "madder", line: 1.4 }),
        body("M13 25l6.4 5.4 7-5z", { wash: "madder", line: 1.4 }),
        body("M6 24c6-2.4 18-3.4 28-3.4 3 0 5 1.2 6 3.4-1 2.2-3 3.4-6 3.4-10 0-22-1-28-3.4z", {
          box: [6, 20.6, 40, 27.4],
          wash: "madder",
          hatch: { from: 48 },
          line: 2.1,
        }),
        stroke("M14 24h20", 0.8, { dash: "1.2 1.4" }),
        dot(36.4, 22.8, 0.9),
      ),
      P(
        "kick",
        [40, 24],
        stroke("M40 22.6l5-4.4M40.6 23.4l6-1.8M40.6 24.6l6 1.8M40 25.4l5 4.4", 1.3),
      ),
    ],
  },
  // Coquille (ostracode) : deux valves en haricot, des antennes qui rament devant.
  ostracod: {
    role: "defend",
    rank: 4,
    loco: "cils",
    pieces: [
      P(
        "beat",
        [37.6, 28],
        stroke(
          "M37.6 27.4c3-.4 5.6.6 7.6 2.6M37.6 29c2.4 2 3.4 4.4 3.8 7.4M37 26.4c3-1.4 6.4-1.6 9-.4M42.4 28.4l1.4-1.4M40.4 32l1.6-.6",
          1.2,
        ),
      ),
      S(
        body("M7 26c0-8 7-13 17-13 9 0 16 5 16 11 0 7-7 11-17 11-9 0-16-3-16-9z", {
          box: [7, 13, 40, 35],
          wash: "prussian",
          hatch: { from: 52, cross: 66 },
          stipple: 1.6,
        }),
        stroke("M9.4 27.6c4 2 10 3 15 3s10.6-1 14.6-4", 1),
        stroke("M12 19c3-3 8-4.4 13-4.4", 0.9, { dash: "1 1.6" }),
        dot(34.4, 19.4, 1.2),
      ),
    ],
  },
  // Nuée (krill) : une crevette arquée, son grand œil noir, ses pattes en peigne.
  krill: {
    role: "file",
    rank: 4,
    loco: "cils",
    pieces: [
      P(
        "beat",
        [19, 27],
        stroke("M12 26.4l-1.2 4.4M16 27l-1.2 4.4M20 27.2l-1.2 4.4M24 27.2l-1.2 4.4", 1.3),
      ),
      S(
        stroke("M31 27.4l1 4.6M35 27l1.4 4.4M38.4 26l1.6 4", 0.9),
        body("M8 23.4L2.6 18.6c-1.2 3.4-1.2 6.4 0 10z", { line: 1.5 }),
        body("M6 22c6-4 14-6.6 24-6.6 6 0 11 1.4 14 4.6-2 4-6 6.6-12 7.4-8 1-17 .4-25-1.4z", {
          box: [6, 15, 44, 28],
          wash: "verdigris",
          hatch: { from: 52 },
          stipple: 0.8,
        }),
        stroke(bars([13, 18, 23], 18.6, 26.6, -0.8), 0.9),
        stroke("M30 15.8c-1.2 4-1.2 7.8 0 11.4", 1),
        body(circle(38.8, 19.8, 2.3), { line: 1.2 }),
        dot(38.8, 19.8, 1.4),
        stroke("M43 19c2-3 3-6 4-9M44 20.6c1.4-1 2.6-1 3.6-.4", 1.1),
      ),
    ],
  },
  // Filtreuse (appendiculaire) : un petit corps dans sa logette de mucus, sa queue qui bat.
  larvacean: {
    role: "porte",
    rank: 4,
    loco: "ondule",
    pieces: [
      S(
        stroke(ellipse(24, 23, 20, 16), 1.2, { dash: "1.8 1.8" }),
        stroke("M15 13l9 10 9-10M15 33l9-10 9 10", 0.7, { dash: "1 1.6" }),
        stroke("M9 17h.01M11 30h.01M31 11.6h.01M36 33h.01M40 18h.01M41 27h.01", 2.2),
      ),
      P(
        "tail",
        [21, 23],
        body("M21 22c4 1 8-1.4 11 .6s5 3.4 8 2.4c-2 2.4-5 2.6-8 1.4s-7 0-11-2z", {
          wash: "gamboge",
          line: 1.4,
        }),
      ),
      S(
        body(ellipse(16.6, 22, 5.4, 4.2), {
          box: [11, 17.8, 22, 26.2],
          wash: "gamboge",
          hatch: { from: 38 },
          stipple: 1,
          line: 1.9,
        }),
        dot(19, 21, 0.9),
      ),
    ],
  },

  // ——— Rang 5 ———
  // Scorpion (euryptéride) : vu de dessus, un bouclier de tête, un abdomen en anneaux, un dard.
  eurypterid: {
    role: "frappe",
    rank: 5,
    loco: "marche",
    pieces: [
      P(
        "legA",
        [34, 16],
        stroke(
          "M38.4 17l3-4.4 3 .4M35.6 16l1.6-5.6 3-1.6M32.6 15.6l-1.4-5.6M30 15.8c-1.2-3-3-5.6-5.6-7.2",
          1.3,
        ),
        body(leaf(24.6, 8, 3.6, 1.8, -24), { wash: "madder", line: 1.2 }),
      ),
      P(
        "legB",
        [34, 32],
        stroke(
          flip(
            "M38.4 17L41.4 12.6L44.4 13M35.6 16L37.2 10.4L40.2 8.8M32.6 15.6L31.2 10M30 15.8C28.8 12.8 27 10.2 24.4 8.6",
          ),
          1.3,
        ),
        body(leaf(24.6, 40, 3.6, 1.8, 24), { wash: "madder", line: 1.2 }),
      ),
      S(
        body("M10 22.6L2 24l8 1.4z", { line: 1.4 }),
        body(
          "M42 24c0-5-3-8-8-8.4l-4-.2c-5 0-9 1-13 2.6L10 21v6l7 3c4 1.6 8 2.6 13 2.6l4-.2c5-.4 8-3.4 8-8.4z",
          {
            box: [10, 15.4, 42, 32.6],
            wash: "madder",
            hatch: { from: 52, cross: 66 },
            stipple: 0.8,
          },
        ),
        stroke(
          "M30 15.4v17.2M25 16.2c-.6 5-.6 10.6 0 15.6M20 17.4c-.6 4.4-.6 8.8 0 13.2M15 19.4c-.4 3-.4 6.2 0 9.2",
          0.9,
        ),
        body(ellipse(37, 20.4, 1.6, 1.1), { line: 1 }),
        body(ellipse(37, 27.6, 1.6, 1.1), { line: 1 }),
        stroke("M42 22.6l3-1.4 1.4 1M42 25.4l3 1.4 1.4-1", 1.3),
      ),
    ],
  },
  // Cuirasse (trilobite) : vu de dessus, trois lobes, des anneaux, des pattes qui dépassent.
  trilobite: {
    role: "defend",
    rank: 5,
    loco: "marche",
    pieces: [
      P("legA", [22, 11], stroke("M15 11.4l-1.4-3M20 11l-1.4-3M25 11l-1.4-3", 1.2)),
      P("legB", [22, 37], stroke("M15 36.6l-1.4 3M20 37l-1.4 3M25 37l-1.4 3", 1.2)),
      S(
        body("M31.6 11.8L22.6 8l6 5.4z", { line: 1.2 }),
        body("M31.6 36.2L22.6 40l6-5.4z", { line: 1.2 }),
        body("M44 24c0-8-5-13-12-13H17c-6 0-11 5-11 13s5 13 11 13h15c7 0 12-5 12-13z", {
          box: [6, 11, 44, 37],
          wash: "prussian",
          hatch: { from: 52, cross: 66 },
          stipple: 0.7,
        }),
        stroke("M8.6 21.2h25M8.6 26.8h25", 1),
        stroke(bars([14, 17.6, 21.2, 24.8, 28.4], 11.4, 36.6, 0), 0.8),
        stroke(
          "M12 13.4c-1 3-1.4 7-1.4 10.6s.4 7.6 1.4 10.6M31.6 11.6c-.8 4-1.2 8-1.2 12.4s.4 8.4 1.2 12.4",
          0.9,
        ),
        body(ellipse(38, 24, 4.4, 3.4), { wash: "prussian", line: 1.4 }),
        stroke("M35.4 17.6c1 1 2 1.4 3 1.4M35.4 30.4c1-1 2-1.4 3-1.4", 1.3),
      ),
    ],
  },
  // Anguille (conodonte) : un corps d'anguille, de grands yeux, une queue à rayons qui ondule.
  conodont: {
    role: "file",
    rank: 5,
    loco: "ondule",
    pieces: [
      P(
        "tail",
        [23, 24.4],
        body("M24 21.6c-6 .6-12 2-21 2.8 9 .6 15 2.2 21 3z", {
          box: [3, 21.6, 24, 27.4],
          wash: "verdigris",
          hatch: { from: 44 },
          line: 1.9,
        }),
        stroke("M7 23.6l-1.2-3.4M10.4 23.2l-.8-3.6M7 25l-1.2 3.4M10.4 25.6l-.8 3.6", 0.8),
        stroke("M15 22.8l1.8 1.6-1.8 1.6M19.4 22.2l2 2.2-2 2.2", 0.8),
      ),
      S(
        body(
          "M41 24.4c0-3.4-2.4-5.6-6-5.6-4 0-9 1-13 2.2v6.8c4 1.2 9 2.2 13 2.2 3.6 0 6-2.2 6-5.6z",
          {
            box: [22, 18.8, 41, 30],
            wash: "verdigris",
            hatch: { from: 52 },
            stipple: 0.8,
          },
        ),
        stroke("M25 21.6l2 2.8-2 2.8M29.4 20.8l2 3.6-2 3.6", 0.8),
        body(circle(35.4, 23.8, 2.7), { line: 1.4 }),
        dot(35.8, 23.8, 1.4),
        stroke("M41 23.4l2.2-1.2M41 25.4l2.2 1.2", 1.1),
      ),
    ],
  },
  // Nautile (nautiloïde droit) : une coquille en cône cloisonnée ; il file coquille devant.
  nautiloid: {
    role: "porte",
    rank: 5,
    loco: "bonds",
    pieces: [
      P(
        "kick",
        [9, 24],
        stroke(
          "M9 21c-3-1-5-3-7-3M8.6 23.4c-3 0-5-.6-7-.4M8.6 25.6c-3 .4-5 1.4-7 2.4M9.4 27.6c-2 1.4-4 3-5.4 5",
          1.3,
        ),
      ),
      S(
        body("M14.4 17.4c-3 0-5.6 3-5.6 6.6s2.6 6.6 5.6 6.6z", { line: 1.6 }),
        dot(11.8, 22, 1.2),
        body("M14 16.4L44 21.4c1.6.4 1.6 2.8 0 3.2L14 31.6z", {
          box: [14, 16.4, 45, 31.6],
          wash: "gamboge",
          hatch: { from: 50, cross: 64 },
        }),
        stroke(
          "M20 17.6c-1.2 4-1.2 8.6 0 12.8M26 18.6c-1 3.4-1 7.4 0 10.8M31.6 19.6c-.8 2.8-.8 6 0 8.8M36.6 20.4c-.6 2-.6 4.6 0 6.6M40.6 21.1c-.4 1.2-.4 2.8 0 4",
          0.9,
        ),
        stroke("M14 25.4h30", 0.8, { dash: "1.2 1.4" }),
      ),
    ],
  },
} satisfies Partial<Record<TroopId, TroopDrawing>>;
