/**
 * Les icônes gravées des quinze évolutions de la cellule (charte v3, § 7 ; G-01, G-04 ;
 * choix 3A du propriétaire, ADR 0100 et 0120). Chacune dit **ce que fait** l'évolution, pas ce
 * qu'elle est : le venin qui fait plus mal, la hotte qui rapporte plus, le marteau qui va plus
 * vite… Le lavis de sa forme principale est la teinte de rôle de sa branche (§ 3) : corail pour
 * le combat (`madder`), clair pour la défense (`prussian`), vert pour la récolte (`verdigris`). Les signes des
 * ressources sont ceux du compteur (G-09) : l'hexagone du sucre, la brique, les grains.
 * Les formes sont sur une grille de 48 points ; la gravure est ajoutée par `game/engrave`.
 */
import type { EvolutionId } from "@o27/data";
import type { Layer } from "./engrave";
import { body, circle, dot, ellipse, spokes, stroke } from "./engrave";
import { hexagon } from "./glyphsOrganelles";

/** Une brique, comme au compteur : un pavé de 12 sur 6. */
const brick = (x: number, y: number): string => `M${String(x)} ${String(y)}h12v6h-12z`;

export const EVOLUTION_GLYPHS: Readonly<Record<EvolutionId, readonly Layer[]>> = {
  // Toxines : les coups font plus mal. Le crochet courbe, et la goutte de venin qui en tombe.
  venom: [
    body("M14 12c4 1 8 1 11 0 1 9-1 17-6 23 1-8-1-15-5-23z", {
      box: [14, 11, 26, 35],
      wash: "soft",
      hatch: { from: 42, cross: 52 },
      line: 2,
    }),
    stroke("M18.5 15c1.6 5 2 10 1.4 15", 1, { dash: "1.4 1.6" }),
    body("M4 5h40v3c-4 4-11 5.5-20 5.5S8 12 4 8z", {
      box: [4, 5, 44, 13.5],
      wash: "soft",
      hatch: { from: 40, cross: 50 },
      line: 2,
    }),
    body("M30 12c2 .6 4 .6 6 0 0 4-1 7-3 9.4 0-3.6-1-6.4-3-9.4z", { line: 1.6 }),
    body("M22 36c3 4 4.8 6.4 4.8 8.6a4.8 4.8 0 0 1-9.6 0c0-2.2 1.8-4.6 4.8-8.6z", {
      wash: "madder",
      hatch: { from: 64, cross: 70 },
      line: 1.9,
    }),
  ],

  // Division de guerre : les cellules de combat naissent plus vite. Une cellule épineuse qui se
  // partage en deux, le sillon au milieu.
  frenzy: [
    stroke(`${spokes([16, 24], 10, 14.5, 45, 22.5)}${spokes([32, 24], 10, 14.5, 45, 22.5)}`, 2),
    body("M24 17.2A10.5 10.5 0 1 0 24 30.8A10.5 10.5 0 1 0 24 17.2z", {
      box: [5.5, 13.5, 42.5, 34.5],
      wash: "madder",
      hatch: { from: 52, cross: 62 },
      stipple: 1.6,
    }),
    stroke("M24 15v18", 1.2, { dash: "1.6 1.6" }),
    dot(14, 22, 1.7),
    dot(30, 22, 1.7),
  ],

  // Poches à butin : les cellules filles rapportent plus. La hotte tressée, pleine à déborder.
  plunder: [
    body(hexagon(15, 16, 6.5), { wash: "gamboge", line: 1.6 }),
    body("M23 14.5l11.6-3.2 1.6 5.8-11.6 3.2z", { wash: "madder", line: 1.5 }),
    dot(38, 18, 1.8),
    body("M7 22h34l-4 20H11z", {
      box: [7, 22, 41, 42],
      wash: "madder",
      hatch: { from: 58, cross: 68 },
    }),
    stroke("M9 29h30M10.4 35.5h27.2M15 22l1.6 20M24 22v20M33 22l-1.6 20", 1),
    stroke("M5 22h38", 2.6),
  ],

  // Nage rapide : les trajets dans l'océan raccourcissent. L'ancien détour en pointillé, la
  // flèche droite jusqu'au but.
  pursuit: [
    stroke("M8 37C3 25 5 12 15 8.5S30 6 35.5 7.5", 1.4, { dash: "2 2.2" }),
    stroke(circle(40, 8, 4.2), 1.8, { fill: "paper" }),
    dot(40, 8, 1.4),
    stroke("M9 39L28 20", 3),
    body("M36 12L31.7 23.3 24.7 16.3z", {
      box: [24.7, 12, 36, 23.3],
      wash: "madder",
      hatch: { from: 50 },
      line: 1.8,
    }),
    dot(8, 40, 2.6),
    stroke("M24 43c3-2 6 2 9 0s6 2 9 0", 1.3),
  ],

  // Carapace : la défense tient mieux. Le dard se brise sur la carapace bombée.
  shell: [
    stroke("M5 5L16 16", 2.4),
    stroke("M4.5 9.5l2.5-2.5M9.5 4.5L7 7", 1.4),
    body("M23 7.5l6.5-1.6-2.8 6z", { wash: "soft", line: 1.4 }),
    stroke("M19.5 13.5l-.6-3M22.5 16.5l3-.6M16 18.5l-3 .4", 1.2),
    body("M8 43C8 30 16 21 27 21S46 30 46 43z", {
      box: [8, 21, 46, 43],
      wash: "prussian",
      hatch: { from: 62, cross: 72 },
      stipple: 1,
    }),
    stroke("M14 43c0-8 6-14 13-14s13 6 13 14M27 21v8M18 25l3 5.5M36 25l-3 5.5", 1.1),
    stroke("M5 43h42", 2.3),
  ],

  // Sobriété : les cellules filles mangent moins. La demi-ration de sucre, et celle qui la mange.
  frugal: [
    stroke("M20 9L31.26 15.5 31.26 28.5 20 35", 1.3, { dash: "2 2" }),
    body("M20 9L8.74 15.5 8.74 28.5 20 35z", {
      box: [8.74, 9, 20, 35],
      wash: "prussian",
      hatch: { from: 40, cross: 48 },
    }),
    body(circle(37, 37, 7), { box: [30, 30, 44, 44], wash: "soft", stipple: 1.4, line: 1.9 }),
    dot(38, 36, 1.8),
  ],

  // Grandes réserves : la cellule garde plus. Le tonneau cerclé, plein à ras bord.
  reserve: [
    body(hexagon(16, 13, 5.5), { wash: "gamboge", line: 1.5 }),
    body(brick(24, 10), { wash: "madder", line: 1.4 }),
    body("M11 18h26c2.5 8 2.5 18 0 26H11c-2.5-8-2.5-18 0-26z", {
      box: [8.5, 18, 39.5, 44],
      wash: "prussian",
      hatch: { from: 58, cross: 70 },
    }),
    stroke("M18 18.5c-1 8-1 17 0 25M30 18.5c1 8 1 17 0 25M24 18.5v25", 0.9),
    stroke("M9.6 24.5h28.8M9.6 37.5h28.8", 2),
    stroke("M10 18h28", 2.3),
  ],

  // Réparation rapide : les chantiers vont plus vite. Le marteau qui frappe, et son élan.
  repair: [
    stroke("M14 7c-4 3-6 7-6 11M9 3.5C4 7.5 2 12 2 17", 1.2, { dash: "1.6 1.8" }),
    stroke("M7 42L27 22", 3.2),
    body("M25.4 7L41 22.6 34.6 29 19 13.4z", {
      box: [19, 7, 41, 29],
      wash: "prussian",
      hatch: { from: 50, cross: 60 },
    }),
    stroke("M43 32l3 1M39.5 35l1 3M44.5 27.5l3-1", 1.3),
  ],

  // Enzymes : le sucre se fait plus vite. La lame de l'enzyme coupe la chaîne de sucre.
  enzymes: [
    body(`${hexagon(11, 31, 6.5)}${hexagon(24, 31, 6.5)}`, { wash: "gamboge", line: 1.7 }),
    stroke("M16.6 31h1.8", 1.6),
    body(hexagon(39, 35, 6.5), { wash: "gamboge", line: 1.7 }),
    body("M27 6h10l-5 22z", {
      box: [27, 6, 37, 28],
      wash: "verdigris",
      hatch: { from: 50 },
      line: 1.9,
    }),
    stroke("M44 25.5l2-2M41 24l.6-2.6", 1.2),
  ],

  // Synthèse : les briques se font plus vite. La truelle pose une brique de plus sur le mur.
  synthesis: [
    body(`${brick(3, 36)}${brick(17, 36)}${brick(10, 29)}`, { wash: "madder", line: 1.5 }),
    body(brick(24, 29), { wash: "madder", line: 1.5 }),
    body("M27 27L33.5 10.5 43.5 20.5z", {
      box: [27, 10.5, 43.5, 27],
      wash: "verdigris",
      hatch: { from: 54, cross: 62 },
      line: 1.9,
    }),
    stroke("M38.5 15.5l2.5-2.5", 1.8),
    stroke("M41.5 12l5-5", 3.6),
  ],

  // Fourrage : l'océan rapporte plus. L'épuisette qui ramasse dans les vagues.
  foraging: [
    stroke("M6 8L19 25", 2.8),
    body("M18 26c0 10 6 17 13 17s13-7 13-17z", {
      box: [18, 26, 44, 43],
      wash: "verdigris",
      hatch: { from: 66, cross: 74 },
    }),
    stroke("M24 27l9 15M31 26.5l8 11M37 27l4 6M38 27.5l-9 14.5M31 27l-8 11M25 27l-4 6", 0.8),
    body(hexagon(31, 33, 4.2), { wash: "gamboge", line: 1.4 }),
    stroke(ellipse(31, 26, 13, 2.8), 2),
    stroke("M2 40c3-2 6 2 9 0s6 2 9 0", 1.4),
  ],

  // Digestion : chaque chasse rapporte plus de protéines. Le mortier broie la proie en grains.
  digestion: [
    body("M40 3.5c2 .8 3 2.6 2.2 4.4L31 27c-1 2-3.6 2.6-5.4 1.4s-2.2-3.4-1-5.2z", {
      wash: "soft",
      line: 1.9,
    }),
    body("M7 24h34c0 10-7 17-17 17S7 34 7 24z", {
      box: [7, 24, 41, 41],
      wash: "verdigris",
      hatch: { from: 58, cross: 68 },
    }),
    body("M16 40h16l2 4H14z", { wash: "soft", line: 1.6 }),
    stroke("M5 24h38", 2.4),
    dot(11, 18, 2),
    dot(17, 13, 2),
    dot(9, 9.5, 2),
  ],

  // Férocité : le héros offensif frappe plus fort. La gueule grande ouverte, crocs dehors, et
  // l'élan de la morsure.
  ferocity: [
    body("M8 10C16 4 32 4 40 10V14L37 21 34 14 30 22 26 14 22 22 18 14 14 22 11 14 8 21z", {
      box: [8, 5.5, 40, 22],
      wash: "madder",
      hatch: { from: 48, cross: 58 },
      line: 1.8,
    }),
    body("M8 38L11 30 14 36 18 29 22 36 26 29 30 36 34 29 37 36 40 30V38C32 44 16 44 8 38z", {
      box: [8, 29, 40, 42.5],
      wash: "soft",
      line: 1.8,
    }),
    stroke("M2 22l4 2M2 30l4-2M46 22l-4 2M46 30l-4-2", 1.3),
  ],

  // Ténacité : le héros défensif tient plus longtemps. La muraille crénelée, et la bannière
  // plantée au sommet.
  rampart: [
    body("M5 44V18h6.5v5h4v-5h6.5v5h4v-5h6.5v5h4v-5h6.5V44z", {
      box: [5, 18, 43, 44],
      wash: "prussian",
      hatch: { from: 56, cross: 66 },
    }),
    stroke("M5 31h38M5 37.5h38M14 23v8M30 23v8M22 31v6.5M38 31v6.5M14 37.5v6.5M30 37.5v6.5", 0.9),
    stroke("M24.5 18V4", 1.6),
    body("M25 4.5l10 3.5-10 3.5z", { wash: "soft", line: 1.4 }),
    stroke("M3 44h42", 2.3),
  ],

  // Courant porteur : le héros de mouvement va plus vite. La vague qui porte une cellule sur sa
  // crête, et la traînée qu'elle laisse.
  current: [
    body("M3 33c4-5 9-5 13 0s9 5 13 0 9-5 13 0V44H3z", {
      box: [3, 29, 42, 44],
      wash: "verdigris",
      hatch: { from: 60, cross: 70 },
    }),
    stroke("M6 39c4-3 8 3 12 0s8 3 12 0 8 3 12 0", 1),
    body(circle(34, 23, 6), { box: [28, 17, 40, 29], wash: "soft", stipple: 1.4, line: 1.9 }),
    dot(35.5, 21.5, 1.7),
    stroke("M10 15h15M5 21h19M12 27h7", 1.3, { dash: "2 1.6" }),
  ],
};
