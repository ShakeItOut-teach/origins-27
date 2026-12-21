/**
 * Ce que le joueur choisit pour sa lame (ADR 0134, 0150) : la place de chaque organite, sa couleur
 * (l'un des six pigments, ou celle d'origine), le fond de la lame (une coloration), la vue de la
 * Cellule (la lame, ou le tableau), et ce qu'il a déjà fait de l'appui long (l'astuce). Rien de ce qui compte pour le jeu : c'est gardé
 * sur l'appareil seulement. Une valeur absente, ancienne ou abîmée rend les choix de départ, et un
 * appareil qui refuse d'écrire garde le choix le temps de l'ouverture (règle F-19).
 */
import { ORGANELLE_IDS, PIGMENT_IDS } from "@o27/data";
import type { OrganelleId, PigmentId, UiElementId } from "@o27/data";
import type { CSSProperties } from "react";
import { isRecord } from "./read";
import { readJson, writeJson, writeText } from "./shelf";
import type { Shelf } from "./shelf";
import type { Layout } from "./slideLayout";

/**
 * Déplacer un organite et les réglages de la lame s'ouvrent un peu après elle, avec le bouton
 * Améliorer (palier 2) : il y a alors plusieurs organites à placer. La vue en tableau vient avec la
 * file des chantiers (palier 4), quand la lame en porte assez pour qu'un tableau aide. Deux
 * éléments déjà dans la table de déblocage : une ligne à eux demanderait un tuto chacun, et sa
 * récompense (ADR 0134). Les paliers sont ceux de l'ancien Arranger et de l'ancienne bascule
 * (ADR 0150).
 */
export const ARRANGE_OPENS_WITH: UiElementId = "upgradeButton";
export const TABLE_OPENS_WITH: UiElementId = "buildQueue";

export const SLIDE_LOOK_KEY = "o27.lame.v1";
export const CELL_VIEW_KEY = "o27.cellule-vue.v1";
export const SLIDE_TIP_KEY = "o27.lame-astuce.v1";

/** Les fonds de la lame : sans coloration, puis trois colorations de laboratoire. */
export const STAINS = ["plain", "gram", "methylene", "eosin"] as const;
export type Stain = (typeof STAINS)[number];

/** Les deux vues de la Cellule : la lame (le monde), ou le tableau, en lignes. */
export const CELL_VIEWS = ["world", "table"] as const;
export type CellView = (typeof CELL_VIEWS)[number];

export interface SlideLook {
  readonly layout: Layout;
  /** Le lavis choisi de chaque organite ; absent, celui de sa gravure. */
  readonly wash: Readonly<Partial<Record<OrganelleId, PigmentId>>>;
  readonly stain: Stain;
}

export const SLIDE_LOOK_DEFAULT: SlideLook = { layout: {}, wash: {}, stain: "plain" };

const isOrganelle = (value: string): value is OrganelleId =>
  ORGANELLE_IDS.some((id) => id === value);

const isPigment = (value: unknown): value is PigmentId => PIGMENT_IDS.some((id) => id === value);

const isStain = (value: unknown): value is Stain => STAINS.some((id) => id === value);

/** Les choix gardés, chacun relu à part : ce qui est abîmé est oublié, le reste demeure. */
export function readSlideLook(storage: Shelf): SlideLook {
  const saved = readJson(storage, SLIDE_LOOK_KEY);
  if (!isRecord(saved)) return SLIDE_LOOK_DEFAULT;
  const layout: Partial<Record<OrganelleId, number>> = {};
  if (isRecord(saved.layout)) {
    for (const [id, spot] of Object.entries(saved.layout)) {
      // La grille vérifie la case elle-même (`settleLayout`) ; ici, seulement un nombre.
      if (isOrganelle(id) && typeof spot === "number") layout[id] = spot;
    }
  }
  const wash: Partial<Record<OrganelleId, PigmentId>> = {};
  if (isRecord(saved.wash)) {
    for (const [id, pigment] of Object.entries(saved.wash)) {
      if (isOrganelle(id) && isPigment(pigment)) wash[id] = pigment;
    }
  }
  return { layout, wash, stain: isStain(saved.stain) ? saved.stain : "plain" };
}

/** `false` si l'appareil refuse d'écrire : le choix vaut quand même jusqu'à la fermeture. */
export function saveSlideLook(storage: Shelf, look: SlideLook): boolean {
  return writeJson(storage, SLIDE_LOOK_KEY, look);
}

/** La vue gardée : la lame, sauf si le joueur a choisi le tableau. */
export function readCellView(storage: Shelf): CellView {
  try {
    return storage.getItem(CELL_VIEW_KEY) === "table" ? "table" : "world";
  } catch {
    return "world";
  }
}

export function saveCellView(storage: Shelf, view: CellView): boolean {
  return writeText(storage, CELL_VIEW_KEY, view);
}

/** Ce que montre l'onglet Cellule : le tableau n'existe qu'une fois débloqué. */
export interface CellParts {
  /** Le tableau, à la place de la lame. */
  readonly table: boolean;
  /** La lame sous les yeux. */
  readonly slide: boolean;
}

/** `shown` : la Cellule ouverte, sur sa lame ; `tableOpen` : la vue en tableau est débloquée. */
export function cellParts(shown: boolean, tableOpen: boolean, view: CellView): CellParts {
  const table = shown && tableOpen && view === "table";
  return { table, slide: shown && !table };
}

/** Ce que le joueur a déjà fait de l'appui long : soulever un organite, ouvrir le menu du noyau. */
export interface SlideTip {
  readonly lift: boolean;
  readonly menu: boolean;
}

/** Le relevé gardé ; absent ou abîmé : rien n'est encore fait, l'astuce se montre. */
export function readSlideTip(storage: Shelf): SlideTip {
  const saved = readJson(storage, SLIDE_TIP_KEY);
  if (!isRecord(saved)) return { lift: false, menu: false };
  return { lift: saved.lift === true, menu: saved.menu === true };
}

export function saveSlideTip(storage: Shelf, tip: SlideTip): boolean {
  return writeJson(storage, SLIDE_TIP_KEY, tip);
}

/**
 * L'astuce se montre sur la lame tant que le joueur n'a fait aucun appui long ; un seul, sur un
 * organite ou sur le noyau, la fait taire pour de bon (propriétaire, 21/12/2026, ADR 0152).
 */
export function tipPending(tip: SlideTip): boolean {
  return !(tip.lift || tip.menu);
}

/** Le fond d'une lame : le jeton de sa coloration, posée sur la lame et sur sa pastille (ADR 0151). */
export function stainOf(stain: Stain): CSSProperties {
  return { "--slide-stain": `var(--slide-${stain})` } as CSSProperties;
}

/** Le lavis d'un organite changé : « d'origine » (`null`) l'efface. */
export function withWash(look: SlideLook, id: OrganelleId, pigment: PigmentId | null): SlideLook {
  const kept = Object.entries(look.wash).filter(([one]) => one !== id);
  const wash = Object.fromEntries(pigment === null ? kept : [...kept, [id, pigment]]) as Partial<
    Record<OrganelleId, PigmentId>
  >;
  return { ...look, wash };
}
