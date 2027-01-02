/**
 * La grille des gènes vue de l'écran (ADR 0112) : trois lignes de quatre gènes, une colonne par
 * famille. Ce module met l'état du moteur en forme pour le dessin : l'état de chaque ligne et de
 * chaque gène, les gènes que le joueur touche avant de les prendre, les deux traits qui relient
 * ses choix d'une ligne à l'autre, et ce qu'une ligne fermée attend. Aucune règle de jeu ici :
 * la ligne ouverte, son prix et ce qui la bloque viennent de `@o27/core` (règle F-01).
 */
import {
  geneRowOffer,
  genesPrice,
  ownedInRow,
  rowDone,
  rowGenes,
  rowTier,
  seasonDay,
} from "@o27/core";
import type { GameEvent, GeneRowOffer, PlayerState } from "@o27/core";
import {
  BALANCE,
  CHAPTER_NAME_KEYS,
  GENE_FAMILIES,
  GENE_ROWS,
  RESOURCE_IDS,
  chapterDay,
} from "@o27/data";
import type { MutationId, Order, TextKey } from "@o27/data";
import { fillText, formatCount, translate } from "./text";
import type { Lang } from "./text";
import { isTierOpen } from "./unlock";

/** Une ligne : validée (ses gènes pris), ouverte (on y choisit), ou pas encore ouverte. */
export type RowState = "done" | "open" | "locked";

/** Un gène : pris, écarté, touché (pas encore pris), libre dans la ligne ouverte, ou fermé. */
export type GeneLook = "owned" | "discarded" | "picked" | "open" | "locked";

export interface GeneCell {
  readonly id: MutationId;
  readonly row: number;
  /** La colonne : la famille du gène, dans l'ordre de `GENE_FAMILIES`. */
  readonly column: number;
  readonly look: GeneLook;
  /** Le trait qui passe par ce gène (0 : le premier, 1 : le second), pris ou touché ; sinon rien. */
  readonly trait: number | null;
}

export interface GeneRow {
  readonly row: number;
  readonly state: RowState;
  readonly cells: readonly GeneCell[];
}

/**
 * Un morceau de trait entre deux lignes, d'une colonne à une autre. `to` vide : l'amorce, le
 * trait déjà tracé qui attend la ligne suivante. `pending` : il mène à un gène touché, pas
 * encore pris (pointillé).
 */
export interface TraitSegment {
  readonly trait: number;
  readonly from: number;
  readonly to: number | null;
  readonly pending: boolean;
}

/** L'état d'une ligne : validée, ouverte à son palier, sinon fermée. */
export function rowState(state: PlayerState, row: number): RowState {
  if (rowDone(state, row)) return "done";
  const offer = geneRowOffer(state);
  return offer?.row === row && offer.blocked !== "locked" ? "open" : "locked";
}

/** Le trait d'un gène pris ou touché dans une ligne : sa place parmi les gènes de la ligne. */
function traitOf(owned: readonly MutationId[], picks: readonly MutationId[], id: MutationId) {
  const index = owned.indexOf(id);
  if (index >= 0) return index;
  const picked = picks.indexOf(id);
  return picked >= 0 ? owned.length + picked : null;
}

function lookOf(row: RowState, owned: boolean, picked: boolean): GeneLook {
  if (owned) return "owned";
  if (row === "done") return "discarded";
  if (row === "locked") return "locked";
  return picked ? "picked" : "open";
}

/**
 * La grille entière, ligne 1 en haut. `picks` : les gènes touchés dans la ligne ouverte, dans
 * l'ordre où le joueur les a touchés ; ils ne comptent que dans la ligne ouverte.
 */
export function geneGrid(state: PlayerState, picks: readonly MutationId[]): readonly GeneRow[] {
  return Array.from({ length: GENE_ROWS }, (_, index) => {
    const row = index + 1;
    const status = rowState(state, row);
    const owned = ownedInRow(state, row);
    const touched = status === "open" ? picks : [];
    const cells = rowGenes(row).map((id) => {
      const mine = owned.includes(id);
      const picked = touched.includes(id);
      return {
        id,
        row,
        column: GENE_FAMILIES.indexOf(BALANCE.mutations[id].family),
        look: lookOf(status, mine, picked),
        trait: mine || picked ? traitOf(owned, touched, id) : null,
      };
    });
    return { row, state: status, cells };
  });
}

/** La colonne du gène qui porte ce trait dans cette ligne, et s'il n'est que touché. */
function traitCell(grid: readonly GeneRow[], row: number, trait: number) {
  const cell = grid[row - 1]?.cells.find((entry) => entry.trait === trait);
  return cell === undefined ? null : { column: cell.column, pending: cell.look === "picked" };
}

/**
 * Les morceaux des traits, entre chaque ligne et la suivante (`GENE_ROWS - 1` bandes). Un trait
 * relie le gène de son rang d'une ligne à celui de la ligne d'après ; un gène pris sans suite
 * pose une amorce ; vers un gène touché, le trait est en pointillé.
 */
export function traitSegments(grid: readonly GeneRow[]): readonly (readonly TraitSegment[])[] {
  return Array.from({ length: GENE_ROWS - 1 }, (_, index) => {
    const row = index + 1;
    return Array.from({ length: BALANCE.geneGrid.perRow }, (_, trait) => {
      const from = traitCell(grid, row, trait);
      if (from === null) return null;
      const to = traitCell(grid, row + 1, trait);
      if (to !== null) {
        return { trait, from: from.column, to: to.column, pending: from.pending || to.pending };
      }
      return from.pending ? null : { trait, from: from.column, to: null, pending: false };
    }).filter((segment): segment is TraitSegment => segment !== null);
  });
}

/** La hauteur d'une bande de traits entre deux lignes, en points de son dessin (et en pixels). */
export const BAND_HEIGHT = 24;

/** Les coordonnées d'un morceau de trait dans sa bande : 100 de large, `height` de haut. */
export function segmentLine(segment: TraitSegment, height: number) {
  const x = (column: number): number => (column + 0.5) * (100 / GENE_FAMILIES.length);
  const x1 = x(segment.from);
  return segment.to === null
    ? { x1, y1: 0, x2: x1, y2: height / 2 }
    : { x1, y1: 0, x2: x(segment.to), y2: height };
}

/**
 * Toucher un gène de la ligne ouverte : le reprendre s'il était touché ; sinon l'ajouter, et,
 * quand tous les gènes à prendre sont déjà touchés, remplacer le dernier (le premier trait reste).
 */
export function togglePick(
  picks: readonly MutationId[],
  id: MutationId,
  take: number,
): readonly MutationId[] {
  if (picks.includes(id)) return picks.filter((entry) => entry !== id);
  const kept = picks.length >= take ? picks.slice(0, Math.max(0, take - 1)) : picks;
  return [...kept, id];
}

/** « Croiser les traits » : le premier gène touché passe au second trait, et l'inverse. */
export function swapPicks(picks: readonly MutationId[]): readonly MutationId[] {
  return [...picks].reverse();
}

/** Les gènes touchés qui sont encore libres dans la ligne ouverte (une ligne prise les efface). */
export function livePicks(
  offer: GeneRowOffer | null,
  picks: readonly MutationId[],
): readonly MutationId[] {
  return offer === null ? [] : picks.filter((id) => offer.genes.includes(id)).slice(0, offer.take);
}

export function priceFor(offer: GeneRowOffer, count: number): GeneRowOffer["price"] {
  return {
    ...offer.price,
    [BALANCE.geneGrid.price.resource]: genesPrice(offer, Math.max(1, count)),
  };
}

/** Le prix de la ligne se paie-t-il avec la réserve ? */
export function rowAffordable(state: PlayerState, offer: GeneRowOffer, count = 1): boolean {
  const price = priceFor(offer, count);
  return RESOURCE_IDS.every((id) => state.resources[id] >= price[id]);
}

/** Une ligne à prendre maintenant : ouverte, rien ne la bloque, et son prix se paie. */
export function geneRowReady(state: PlayerState): boolean {
  const offer = geneRowOffer(state);
  return offer !== null && offer.blocked === null && rowAffordable(state, offer);
}

export function firstRowChoice(state: PlayerState, visible: boolean): boolean {
  return visible && geneRowOffer(state)?.row === 1 && geneRowReady(state);
}

/** L'ordre qui prend les gènes touchés, dans l'ordre des traits. */
export function chooseOrder(picks: readonly MutationId[]): Order {
  return { type: "chooseGenes", genes: [...picks] };
}

/** Combien de gènes d'une ligne restent écartés une fois la ligne prise. */
export function discardedCount(offer: GeneRowOffer): number {
  return offer.genes.length - BALANCE.geneGrid.perRow;
}

export function confirmText(offer: GeneRowOffer, count: number, lang: Lang): string {
  if (count < offer.take) return translate(lang, "genes.confirm.later");
  return fillText(translate(lang, "genes.confirm.text"), {
    n: formatCount(discardedCount(offer), lang),
  });
}

export function pickMoreText(take: number, count: number, lang: Lang): string | null {
  if (count > 0) return null;
  if (take === 1) return translate(lang, "genes.pickMoreOne");
  return fillText(translate(lang, "genes.pickMore"), { n: formatCount(take, lang) });
}

export function pickText(take: number, lang: Lang): string {
  if (take === 1) return translate(lang, "genes.intro.pickOne");
  return fillText(translate(lang, "genes.intro.pick"), { n: formatCount(take, lang) });
}

/** Le libellé du bouton qui prend les gènes : « Prendre ces 2 gènes », « Prendre ce gène ». */
export function takeLabel(take: number, lang: Lang): string {
  if (take === 1) return translate(lang, "genes.takeOne");
  return fillText(translate(lang, "genes.take"), { n: formatCount(take, lang) });
}

/**
 * Ce qu'attend une ligne fermée, dit au joueur (G-38) : le jour où elle s'ouvre, sinon le
 * chapitre qui l'ouvre ; à son palier, la ligne du dessus encore à choisir.
 */
export function rowOpensText(state: PlayerState, row: number, lang: Lang): string {
  const tier = rowTier(row);
  if (isTierOpen(tier, state.tier)) return translate(lang, "genes.row.opensAfter");
  const day = chapterDay(tier);
  if (day !== null && day > seasonDay(state, state.now)) {
    return fillText(translate(lang, "genes.row.opensDay"), { n: formatCount(day, lang) });
  }
  const chapter: TextKey = CHAPTER_NAME_KEYS[tier] ?? CHAPTER_NAME_KEYS[0];
  return fillText(translate(lang, "genes.row.opensChapter"), { name: translate(lang, chapter) });
}

/** Le mot du trait qu'un gène porte : « 1er trait », « 2e trait ». */
export function traitWord(trait: number, lang: Lang): string {
  return translate(lang, trait === 0 ? "genes.trait.0" : "genes.trait.1");
}

const CELL_LABELS: Readonly<Record<GeneLook, TextKey>> = {
  owned: "genes.cell.owned",
  picked: "genes.cell.picked",
  open: "genes.cell.open",
  discarded: "genes.cell.discarded",
  locked: "genes.cell.locked",
};

/** Ce que dit le lecteur d'écran d'un médaillon : le nom, l'état, et le trait qu'il porte. */
export function cellLabel(cell: GeneCell, lang: Lang, effect: string): string {
  return fillText(translate(lang, CELL_LABELS[cell.look]), {
    name: translate(lang, `mutation.${cell.id}.name`),
    trait: cell.trait === null ? "" : traitWord(cell.trait, lang),
    effect,
  });
}

export function shownGene(grid: readonly GeneRow[], touched: string | null): GeneCell | null {
  const cells = grid.flatMap((row) => row.cells);
  const found = cells.find((cell) => cell.id === touched);
  if (found !== undefined) return found;
  if (cells.some((cell) => cell.look === "open" || cell.look === "picked")) return null;
  return cells.find((cell) => cell.look === "owned") ?? cells[0] ?? null;
}

/** Ce qu'attend chaque ligne fermée de la grille, par numéro de ligne. */
export function rowsOpening(
  state: PlayerState,
  grid: readonly GeneRow[],
  lang: Lang,
): Readonly<Record<number, string>> {
  return Object.fromEntries(
    grid
      .filter((row) => row.state === "locked")
      .map((row) => [row.row, rowOpensText(state, row.row, lang)]),
  );
}

/**
 * Ce que la grille écrit sous ses lignes fermées : chaque consigne une seule fois, sous la première
 * ligne qui la porte (la ligne 3 attend comme la ligne 2 : « une fois la ligne du dessus choisie »
 * ne se répète pas). Le détail d'un gène touché la redit pour sa ligne.
 */
export function rowNotes(
  grid: readonly GeneRow[],
  opens: Readonly<Record<number, string>>,
): Readonly<Record<number, string>> {
  const notes: Record<number, string> = {};
  let last: string | undefined;
  for (const row of grid) {
    const note = opens[row.row];
    if (note !== undefined && note !== last) notes[row.row] = note;
    last = note;
  }
  return notes;
}

/** La ligne où l'on choisit dans la grille : ouverte à son palier ; rien sinon. */
export function choosableRow(state: PlayerState): GeneRowOffer | null {
  const offer = geneRowOffer(state);
  return offer !== null && offer.blocked !== "locked" ? offer : null;
}

/** La dernière ligne de la grille vient d'être prise : les gènes sont tous choisis, l'APEX s'annonce. */
export function announcesApex(events: readonly GameEvent[], state: PlayerState): boolean {
  const isLast = (event: GameEvent): boolean =>
    event.type === "genesChosen" && event.row === GENE_ROWS;
  return events.some(isLast) && rowDone(state, GENE_ROWS);
}
