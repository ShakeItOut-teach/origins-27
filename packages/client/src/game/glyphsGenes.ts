/**
 * Les icônes gravées des douze gènes de la grille (charte Atlas, § 7 ; G-01, G-04 ; ADR 0112).
 * Chacune dit **ce que fait** le gène, pas ce qu'il est : le sucre plus vite, une réserve plus
 * grande, un harpon pour le butin… Le lavis suit la famille, la colonne de la grille :
 * métabolisme en gomme-gutte, prédation en garance, mobilité en bleu de Prusse, résilience en
 * vert-de-gris ; le dessin, lui, change toujours. Les formes sont sur une grille de 48 points ; la
 * gravure (ombre, lavis, hachures, pointillé) est ajoutée par `game/engrave`.
 */
import type { MutationId } from "@o27/data";
import type { Layer } from "./engrave";
import { body, circle, dot, spokes, stroke } from "./engrave";
import { hexagon } from "./glyphsOrganelles";

/** Le sillage de ce qui va plus vite : trois traits en pointillé, à gauche. */
const WAKE = "M3 16h7M1 24h9M3 32h7";

export const GENE_GLYPHS: Readonly<Record<MutationId, readonly Layer[]>> = {
  // Métabolisme rapide : le sucre se fait plus vite, l'hexagone du sucre lancé, son sillage.
  fastMetabolism: [
    stroke(WAKE, 1.2, { dash: "2 2" }),
    body(hexagon(28, 24, 14), {
      box: [16, 10, 40, 38],
      wash: "gamboge",
      hatch: { from: 56, cross: 68 },
      stipple: 1.4,
    }),
    stroke(hexagon(28, 24, 7), 1.1, { dash: "1.2 1.6" }),
  ],

  // Poche digestive : les briques se font plus vite, un sac noué plein de briques.
  digestivePouch: [
    body("M15 16c-5 5-7 10-7 15 0 7 6 11 16 11s16-4 16-11c0-5-2-10-7-15z", {
      box: [8, 16, 40, 42],
      wash: "madder",
      hatch: { from: 58, cross: 70 },
    }),
    stroke("M17 16l-3-8h20l-3 8M15 16h18", 1.8),
    body("M16 27h7v5h-7zM25 27h7v5h-7zM20 34h7v5h-7z", { wash: "madder", line: 1.3 }),
  ],

  // Cils vifs : les récoltes de l'océan rapportent plus, une cellule ciliée au ras des vagues.
  swiftCilia: [
    stroke(spokes([24, 19], 9.5, 15.5, 30, 15), 1.2),
    body(circle(24, 19, 9), {
      box: [15, 10, 33, 28],
      wash: "verdigris",
      hatch: { from: 46, cross: 56 },
      stipple: 1.6,
    }),
    dot(21, 17, 1.6),
    dot(27, 21, 1.6),
    stroke("M4 39c4-3 8 3 12 0s8 3 12 0 8 3 12 0 4 2 6 0", 1.6),
  ],

  // Paroi épaisse : une réserve plus grande, un bocal au mur épais, son niveau qui monte.
  thickWall: [
    body("M9 9h30v29c0 2.5-2 4.5-4.5 4.5h-21C11 42.5 9 40.5 9 38zM15 15v22h18V15z", {
      holed: true,
      box: [9, 9, 39, 43],
      wash: "prussian",
      hatch: { from: 52, cross: 64 },
    }),
    stroke("M15 23h18", 1.2, { dash: "1.6 1.6" }),
    stroke("M19 33l5-5 5 5", 2),
  ],

  // Économe : les constructions coûtent moins, l'étiquette du prix et sa flèche qui descend.
  thrift: [
    body("M6 24L22 8h18v18L24 42z", {
      box: [6, 8, 40, 42],
      wash: "gamboge",
      hatch: { from: 58, cross: 70 },
    }),
    stroke(circle(33, 15, 2.6), 1.6, { fill: "paper" }),
    stroke("M22 18v13M17 26l5 5 5-5", 2.2),
  ],

  // Harpons : les cellules filles rapportent plus de butin, le harpon et sa corde.
  harpoon: [
    stroke("M8 40L32 16", 2.6),
    body("M42 6L37 21 33 15 27 11z", {
      box: [27, 6, 42, 21],
      wash: "madder",
      hatch: { from: 50 },
      line: 2,
    }),
    stroke("M33 15l-1.5 5M27 11l-5 1.5", 1.6),
    stroke("M8 40c-4 1-5 4-3 6M12 36c-3-3-7-2-8 1", 1.1, { dash: "1.4 1.6" }),
  ],

  // Division rapide : les constructions vont plus vite, le sablier lancé et son sillage.
  quickDivision: [
    stroke(WAKE, 1.2, { dash: "2 2" }),
    body("M16 6h22v3c0 6-6 10-9 15 3 5 9 9 9 15v3H16v-3c0-6 6-10 9-15-3-5-9-9-9-15z", {
      box: [16, 6, 38, 42],
      wash: "verdigris",
      hatch: { from: 60, cross: 72 },
    }),
    stroke("M19 40c1-4 4-6 8-7 4 1 7 3 8 7zM22 12h10", 1.4),
    stroke("M14 6h26M14 42h26", 2.3),
  ],

  // Plaques de cuirasse : la cellule se défend mieux, un écu rond fait d'écailles.
  armorPlates: [
    body(circle(24, 24, 18), {
      box: [6, 6, 42, 42],
      wash: "prussian",
      hatch: { from: 56, cross: 68 },
    }),
    stroke(
      "M8 17c2.7 3.5 7.3 3.5 10 0 2.7 3.5 7.3 3.5 10 0 2.7 3.5 7.3 3.5 10 0M7 27c2.7 3.5 7.3 3.5 10 0 2.7 3.5 7.3 3.5 10 0 2.7 3.5 7.3 3.5 10 0M13 37c2.7 3 7.3 3 10 0 2.7 3 7.3 3 10 0",
      1.3,
    ),
  ],

  // Voracité : chaque chasse rapporte plus de protéines, la gueule ouverte et ses dents.
  voracity: [
    body("M5 18c7-9 31-9 38 0l-5 4H10z", {
      box: [5, 9, 43, 22],
      wash: "gamboge",
      hatch: { from: 40, cross: 52 },
    }),
    body("M5 31l5-4h28l5 4c-7 9-31 9-38 0z", {
      box: [5, 27, 43, 40],
      wash: "gamboge",
      hatch: { from: 62, cross: 74 },
    }),
    stroke("M12 22l3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3M12 27l3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3", 1.2),
  ],

  // Essaimage : les naissances vont plus vite, trois cellules filles lancées ensemble.
  swarming: [
    stroke(WAKE, 1.2, { dash: "2 2" }),
    body(`${circle(21, 15, 6.5)}${circle(35, 24, 6.5)}${circle(21, 33, 6.5)}`, {
      box: [14, 8, 42, 40],
      wash: "madder",
      hatch: { from: 48, cross: 60 },
      line: 1.9,
    }),
    dot(21, 15, 1.7),
    dot(35, 24, 1.7),
    dot(21, 33, 1.7),
  ],

  flagellum: [
    body(`${circle(24, 17, 5.6)}${circle(17.5, 28, 5.6)}${circle(30.5, 28, 5.6)}`, {
      box: [11.9, 11.4, 36.1, 33.6],
      wash: "verdigris",
      hatch: { from: 48, cross: 60 },
      line: 1.9,
    }),
    dot(24, 17, 1.6),
    dot(17.5, 28, 1.6),
    dot(30.5, 28, 1.6),
    stroke("M7 44c1-4 4-1 5-5 1-3-4-6-5.5-13C5 13 13 5 24 5s19 8 17.5 20C40.5 34 34 40 26 40", 2.4),
  ],

  // Dormance : les cellules filles mangent moins, un kyste fermé où dort un croissant de lune.
  dormancy: [
    body(`${circle(24, 24, 18)}${circle(24, 24, 12)}`, {
      holed: true,
      box: [6, 6, 42, 42],
      wash: "prussian",
      hatch: { from: 54, cross: 66 },
      stipple: 1.2,
    }),
    body("M27 16a8 8 0 1 0 0 16a6.4 6.4 0 1 1 0-16z", { wash: "soft", line: 1.6 }),
  ],
};
