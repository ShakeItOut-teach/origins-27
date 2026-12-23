/**
 * Les icônes gravées des quatorze organites de la cellule (charte Atlas, § 7 ; G-01, choix 2A ;
 * ADR 0104). Chacune dit **ce que fait** l’organite, pas ce qu'il est : on la retient sans la
 * lire. Les mêmes dessins servent partout (médaillon sur la cellule, fiche, file des chantiers,
 * arbre) : un rôle, un pictogramme (G-04). Les formes sont sur une grille de 48 points ; la
 * gravure (ombre, lavis, hachures, pointillé) est ajoutée par `game/engrave`.
 */
import type { OrganelleId } from "@o27/data";
import type { Layer } from "./engrave";
import { body, circle, dot, ellipse, spokes, stroke } from "./engrave";

/** L'hexagone du sucre, le même signe que celui du compteur (G-09). */
export function hexagon(cx: number, cy: number, r: number): string {
  const corners = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  });
  return `M${corners.join("L")}z`;
}

export const ORGANELLE_GLYPHS: Readonly<Record<OrganelleId, readonly Layer[]>> = {
  // La Centrale fait le sucre : une mitochondrie, ses crêtes, l'hexagone du sucre au milieu.
  mitochondrion: [
    body(ellipse(24, 24, 19, 12), {
      box: [5, 12, 43, 36],
      wash: "gamboge",
      hatch: { from: 52, cross: 64 },
    }),
    stroke("M10 24c2-5 4 5 6 0s4 5 6 0M26 24c2-5 4 5 6 0s4 5 6 0", 1.1),
    body(hexagon(24, 24, 5.4), { wash: "gamboge", line: 1.6 }),
  ],

  // La Réserve garde le sucre et les briques : un bocal, son niveau, deux briques au fond.
  vacuole: [
    body("M14 10h20v4c4 3 5 6 5 10v12c0 3-2 5-5 5H14c-3 0-5-2-5-5V24c0-4 1-7 5-10z", {
      box: [9, 10, 39, 41],
      wash: "prussian",
      hatch: { from: 56 },
    }),
    stroke("M12 26c4-2 8 2 12 0s8 2 12 0", 1.2, { dash: "1.4 1.8" }),
    body("M14 32h9v5h-9zM25 32h9v5h-9z", { wash: "madder", line: 1.4 }),
    stroke("M14 10h20", 2.3),
  ],

  // Les Cils font nager plus vite : une cellule lancée, ses cils en arrière, son sillage.
  cilia: [
    stroke("M4 18h7M2 24h8M4 30h7", 1.2, { dash: "2 2" }),
    body(ellipse(28, 24, 13, 9), {
      box: [15, 15, 41, 33],
      wash: "verdigris",
      hatch: { from: 56 },
      stipple: 1.6,
    }),
    stroke("M16 18l-4-3M15 22l-5-1M15 26l-5 1M16 30l-4 3", 1.2),
    dot(32, 23, 2.2),
  ],

  // La Fabrique fait les briques : un atelier au toit en dents de scie, ses briques.
  ribosome: [
    body("M6 40V22l8 6v-6l8 6v-6l8 6V14h6v26z", {
      box: [6, 14, 36, 40],
      wash: "soft",
      hatch: { from: 58 },
    }),
    body("M30 33h10v5H30zM34 27h10v5H34z", { wash: "madder", line: 1.4 }),
    stroke("M11 34h3M18 34h3", 1.6),
  ],

  // Le Centrosome fait naître les cellules filles : une cellule, et sa fille qui s'en détache.
  nursery: [
    body(circle(19, 24, 12), {
      box: [7, 12, 31, 36],
      wash: "verdigris",
      hatch: { from: 50, cross: 62 },
      stipple: 1.4,
    }),
    dot(17, 23, 3),
    body(circle(36, 18, 6.5), { box: [29, 11, 43, 25], wash: "verdigris", line: 1.9 }),
    dot(36, 18, 1.6),
    stroke("M30 21.5l-2.2 1.4", 1.1, { dash: "1 1.4" }),
  ],

  // La Paroi défend : un bouclier écartelé.
  wall: [
    body("M24 6l15 5v11c0 10-7 17-15 20C16 39 9 32 9 22V11z", {
      box: [9, 6, 39, 42],
      wash: "prussian",
      hatch: { from: 52, cross: 66 },
    }),
    stroke("M24 12v24M14 20h20", 1.1),
  ],

  // L'Emballeur rapporte plus des récoltes : un colis ficelé.
  golgi: [
    body("M8 18l16-8 16 8v16l-16 8-16-8z", {
      box: [8, 10, 40, 42],
      wash: "soft",
      hatch: { from: 54 },
    }),
    stroke("M8 18l16 8 16-8M24 26v16", 1.6),
    stroke("M16 14l16 8", 1.2, { tone: "madder" }),
  ],

  // Le Noyau commande, aucun organite ne le dépasse : le noyau et son nucléole, couronnés.
  nucleus: [
    body(circle(24, 29, 13), {
      box: [11, 16, 37, 42],
      wash: "madder",
      hatch: { from: 58, cross: 70 },
      stipple: 1.6,
    }),
    body(circle(27, 31, 4), { wash: "madder", line: 1.5 }),
    dot(27, 31, 1.5),
    body("M13 15l3-9 5 5 3-7 3 7 5-5 3 9z", { wash: "gamboge", hatch: { from: 40 }, line: 1.8 }),
  ],

  // L'Estomac fait des protéines à la chasse : une cellule qui avale une proie, trois grains.
  lysosome: [
    body("M24 7a17 17 0 1 1-15 25l11-8-11-8A17 17 0 0 1 24 7z", {
      box: [7, 7, 41, 41],
      wash: "madder",
      hatch: { from: 54 },
    }),
    body(circle(8, 24, 3.4), { wash: "verdigris", line: 1.4 }),
    dot(26, 18, 1.8),
    dot(31, 25, 1.8),
    dot(25, 31, 1.8),
  ],

  // Les Récepteurs donnent des espions : une antenne plantée dans la membrane, qui capte.
  receptor: [
    body(ellipse(24, 34, 15, 7), { box: [9, 27, 39, 41], wash: "verdigris", hatch: { from: 64 } }),
    stroke("M24 28V14", 2.3),
    body(circle(24, 11, 4), { wash: "gamboge", line: 1.7 }),
    stroke("M15 9c-3 3-3 7 0 10M33 9c3 3 3 7 0 10", 1.3),
  ],

  // Le Plasmide, carnet des gènes : un anneau d'ADN, ses barreaux, et le gène qui mute.
  plasmid: [
    body(`${circle(24, 25, 15)}${circle(24, 25, 9)}`, {
      box: [9, 10, 39, 40],
      wash: "verdigris",
      hatch: { from: 58 },
      holed: true,
    }),
    stroke(spokes([24, 25], 9.8, 14.2, 30, 15), 1),
    body(circle(32.5, 16.5, 3.8), { wash: "madder", line: 1.6 }),
  ],

  // Le Réticulum, le laboratoire, fait chercher plus vite : la loupe sur ses replis.
  reticulum: [
    body("M31.3 27.7L42.8 39.2L39.2 42.8L27.7 31.3z", { wash: "soft", hatch: { from: 60 } }),
    body(circle(20, 20, 13), { box: [7, 7, 33, 33], wash: "prussian" }),
    stroke("M10 16c3-3 6 3 9 0s6 3 9 0M10 22c3-3 6 3 9 0s6 3 9 0M13 28c3-3 5 2 8 0", 1.2),
    stroke("M13 13.6h.01M22 13.6h.01M16.4 24.4h.01M25.4 24.4h.01", 2),
  ],

  // Le Symbiosome, la maison des héros : la poche où ils logent, et l'hôte qui y nage.
  symbiosome: [
    body(ellipse(24, 25, 19, 15), {
      box: [5, 10, 43, 40],
      wash: "verdigris",
      hatch: { from: 62, cross: 74 },
      stipple: 1.2,
    }),
    stroke(ellipse(24, 25, 15.4, 11.6), 0.9, { dash: "1.2 1.8" }),
    body("M13 26c4-5 12-6 18-2l5-4-1 6 1 6-5-4c-6 4-14 3-18-2z", {
      wash: "gamboge",
      line: 1.7,
    }),
    dot(17.4, 25, 1.2),
  ],

  // Les Jonctions, l'ambassade : deux cellules voisines, les canaux où passent leurs dons.
  junctions: [
    body("M4 7h10c3 6 3 28 0 34H4z", {
      box: [4, 7, 16, 41],
      wash: "prussian",
      hatch: { from: 34 },
    }),
    body("M44 7H34c-3 6-3 28 0 34h10z", {
      box: [32, 7, 44, 41],
      wash: "prussian",
      hatch: { from: 62 },
    }),
    body("M15 12h18v4H15zM15 22h18v4H15zM15 32h18v4H15z", { wash: "gamboge", line: 1.4 }),
    dot(21, 14, 1.1),
    dot(27, 24, 1.1),
    dot(22, 34, 1.1),
  ],
};
