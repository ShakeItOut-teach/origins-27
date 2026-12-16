/**
 * Les icônes gravées des trois branches de l'arbre des évolutions (charte Atlas, § 7 ; G-01,
 * G-04 ; ADR 0120). Chacune dit **ce que font** les évolutions de sa branche : frapper, tenir,
 * récolter. Elle se pose près du nom de la branche, et seulement là : chaque médaillon porte le
 * dessin de son évolution (`game/glyphsEvolutions`). Son lavis est la teinte de rôle de la
 * branche (§ 3), la même que ses traits : garance pour le combat, bleu de Prusse pour la
 * défense, vert-de-gris pour la récolte.
 * Les formes sont sur une grille de 48 points ; la gravure est ajoutée par `game/engrave`.
 */
import type { EvolutionBranch } from "@o27/data";
import type { Layer, Wash } from "./engrave";
import { body, circle, ellipse, stroke } from "./engrave";

/** La teinte de rôle de chaque branche : le lavis de son icône et la couleur de ses traits. */
export const BRANCH_TONES = {
  combat: "madder",
  defense: "prussian",
  harvest: "verdigris",
} as const satisfies Readonly<Record<EvolutionBranch, Wash>>;

export type BranchTone = (typeof BRANCH_TONES)[EvolutionBranch];

/** Les grains d'un épi : deux par deux le long de la tige, un au sommet. */
const GRAINS = [
  ellipse(34, 13.6, 2, 3),
  ellipse(31.6, 19, 2, 3),
  ellipse(36.4, 19, 2, 3),
  ellipse(31.6, 25, 2, 3),
  ellipse(36.4, 25, 2, 3),
].join("");

export const BRANCH_GLYPHS: Readonly<Record<EvolutionBranch, readonly Layer[]>> = {
  // Le combat : le fer d’une lance, pointé vers le haut ; sa hampe et sa ligature.
  combat: [
    stroke("M21 27L5.6 42.4", 3),
    body("M43 5L33.2 27.2C29.6 29 26 29 24 28L20 24C19 22 19 18.4 20.8 14.8z", {
      box: [19, 5, 43, 29],
      wash: "madder",
      hatch: { from: 50, cross: 58 },
    }),
    stroke("M40.4 7.6L22.4 25.6", 1),
    stroke("M17.4 24.2l6.4 6.4", 3),
  ],

  // La défense : l’ancre qui tient le fond, quoi qu’il arrive (tenir). La carapace est le dessin
  // de l’évolution « Carapace » : une forme, une seule chose (G-04).
  defense: [
    stroke("M24 10.6V40", 3),
    stroke("M15 16h18", 2.6),
    stroke(circle(24, 7, 3.6), 2, { fill: "paper" }),
    body("M5 26l5 4c1.5 6 7 10 14 10s12.5-4 14-10l5-4c0 10-8 18-19 18S5 36 5 26z", {
      box: [5, 26, 43, 44],
      wash: "prussian",
      hatch: { from: 60, cross: 70 },
    }),
  ],

  // La récolte : la faucille, et l'épi mûr dans le creux de sa lame.
  harvest: [
    body("M30 8.1A16 16 0 0 0 8.1 30A20 20 0 0 1 30 8.1z", {
      box: [6, 6, 30, 30],
      wash: "soft",
      hatch: { from: 30, cross: 38 },
      line: 1.8,
    }),
    body("M7.6 29.4l3.4 1.2-3.8 12.4-3.4-1.2z", { wash: "soft", line: 1.6 }),
    stroke("M34 44V16.6", 1.6),
    body(GRAINS, { wash: "verdigris", hatch: { from: 52, cross: 62 }, line: 1.3 }),
  ],
};
