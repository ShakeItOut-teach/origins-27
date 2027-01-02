import { MICRO, createPlayer, rowGenes } from "@o27/core";
import type { GameEvent, PlayerState } from "@o27/core";
import { BALANCE, GENE_ROWS, chapterDay } from "@o27/data";
import type { MutationId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  BAND_HEIGHT,
  announcesApex,
  cellLabel,
  choosableRow,
  chooseOrder,
  discardedCount,
  firstRowChoice,
  geneGrid,
  geneRowReady,
  livePicks,
  pickText,
  pickMoreText,
  rowAffordable,
  rowNotes,
  rowOpensText,
  rowState,
  rowsOpening,
  segmentLine,
  shownGene,
  swapPicks,
  takeLabel,
  togglePick,
  traitSegments,
  traitWord,
} from "./geneGrid";
import { geneEffectFact } from "./geneFacts";

/** La grille des gènes à l'écran (ADR 0112) : états, gènes touchés, traits, lignes fermées. */
const T0 = 1_800_000_000_000;
const DAY = 86_400_000;

function player(change: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier: 4,
    resources: { sugar: 1_000_000 * MICRO, bricks: 0, proteins: 0 },
    ...change,
  };
}

const looks = (state: PlayerState, picks: readonly MutationId[] = []) =>
  geneGrid(state, picks).map((row) => row.cells.map((cell) => cell.look));

describe("l'état de la grille", () => {
  it("au palier du choix : la première ligne ouverte, les autres fermées, une colonne par famille", () => {
    const state = player();
    const grid = geneGrid(state, []);
    expect(grid).toHaveLength(GENE_ROWS);
    expect(grid.map((row) => row.state)).toEqual(["open", "locked", "locked"]);
    expect(grid[0]?.cells.map((cell) => cell.column)).toEqual([0, 1, 2, 3]);
    expect(looks(state)[1]).toEqual(["locked", "locked", "locked", "locked"]);
  });

  it("des gènes touchés : leur trait suit l'ordre du toucher", () => {
    const [a, b] = rowGenes(1);
    if (a === undefined || b === undefined) throw new Error("ligne vide");
    const row = geneGrid(player(), [b, a])[0];
    expect(row?.cells.find((cell) => cell.id === b)?.trait).toBe(0);
    expect(row?.cells.find((cell) => cell.id === a)?.trait).toBe(1);
    expect(row?.cells.filter((cell) => cell.look === "picked")).toHaveLength(2);
  });

  it("une ligne prise : ses gènes pris portent leur trait, les autres sont écartés", () => {
    const state = player({ tier: 4, mutations: ["swiftCilia", "fastMetabolism"] });
    expect(rowState(state, 1)).toBe("done");
    const row = geneGrid(state, ["thrift"])[0];
    expect(row?.cells.map((cell) => [cell.id, cell.look, cell.trait])).toEqual([
      ["fastMetabolism", "owned", 1],
      ["digestivePouch", "discarded", null],
      ["swiftCilia", "owned", 0],
      ["thickWall", "discarded", null],
    ]);
    // Un gène touché ne compte que dans la ligne ouverte : ici, aucune.
    expect(looks(state, ["thrift"])[1]).toEqual(["locked", "locked", "locked", "locked"]);
  });

  it("la ligne suivante à son palier, sans Plasmide : ouverte, mais le Plasmide manque", () => {
    const state = player({ tier: 8, mutations: ["swiftCilia", "fastMetabolism"] });
    expect(rowState(state, 2)).toBe("open");
    expect(choosableRow(state)?.blocked).toBe("needsOrganelle");
    expect(geneRowReady(state)).toBe(false);
  });

  it("une ancienne partie, un seul gène dans la ligne : le gène touché va au second trait", () => {
    const state = player({ tier: 4, mutations: ["thickWall"] });
    const row = geneGrid(state, ["swiftCilia"])[0];
    expect(row?.cells.find((cell) => cell.id === "swiftCilia")?.trait).toBe(1);
    expect(row?.cells.find((cell) => cell.id === "thickWall")?.trait).toBe(0);
  });
});

describe("les traits entre les lignes", () => {
  it("un gène pris sans suite pose une amorce ; vers un gène touché, le trait est en pointillé", () => {
    const owned = player({
      tier: 8,
      mutations: ["swiftCilia", "fastMetabolism"],
      organelles: { ...player().organelles, plasmid: 1 },
    });
    const [first] = traitSegments(geneGrid(owned, []));
    expect(first).toEqual([
      { trait: 0, from: 2, to: null, pending: false },
      { trait: 1, from: 0, to: null, pending: false },
    ]);
    const [touched, last] = traitSegments(geneGrid(owned, ["harpoon"]));
    expect(touched).toEqual([
      { trait: 0, from: 2, to: 1, pending: true },
      { trait: 1, from: 0, to: null, pending: false },
    ]);
    expect(last).toEqual([]);
  });

  it("deux lignes prises : les deux traits pleins d'une ligne à l'autre", () => {
    const state = player({
      tier: 8,
      mutations: ["swiftCilia", "fastMetabolism", "quickDivision", "thrift"],
    });
    const [first] = traitSegments(geneGrid(state, []));
    expect(first).toEqual([
      { trait: 0, from: 2, to: 2, pending: false },
      { trait: 1, from: 0, to: 0, pending: false },
    ]);
  });

  it("un trait se dessine du milieu d'une colonne au milieu d'une autre ; une amorce, à mi-hauteur", () => {
    expect(segmentLine({ trait: 0, from: 0, to: 3, pending: false }, BAND_HEIGHT)).toEqual({
      x1: 12.5,
      y1: 0,
      x2: 87.5,
      y2: BAND_HEIGHT,
    });
    expect(segmentLine({ trait: 1, from: 1, to: null, pending: false }, 24)).toEqual({
      x1: 37.5,
      y1: 0,
      x2: 37.5,
      y2: 12,
    });
  });
});

describe("les gènes touchés", () => {
  it("toucher ajoute, retoucher reprend ; au-delà, le dernier est remplacé", () => {
    expect(togglePick([], "thrift", 2)).toEqual(["thrift"]);
    expect(togglePick(["thrift"], "thrift", 2)).toEqual([]);
    expect(togglePick(["thrift", "harpoon"], "armorPlates", 2)).toEqual(["thrift", "armorPlates"]);
    expect(togglePick(["thrift"], "harpoon", 1)).toEqual(["harpoon"]);
  });

  it("croiser les traits échange les deux gènes", () => {
    expect(swapPicks(["thrift", "harpoon"])).toEqual(["harpoon", "thrift"]);
  });

  it("seuls les gènes encore libres de la ligne ouverte restent touchés", () => {
    const state = player();
    const offer = choosableRow(state);
    expect(livePicks(offer, ["thrift", "thickWall", "swiftCilia", "fastMetabolism"])).toEqual([
      "thickWall",
      "swiftCilia",
    ]);
    expect(livePicks(null, ["thickWall"])).toEqual([]);
  });

  it("l'ordre prend les gènes dans l'ordre des traits", () => {
    expect(chooseOrder(["swiftCilia", "thickWall"])).toEqual({
      type: "chooseGenes",
      genes: ["swiftCilia", "thickWall"],
    });
  });
});

describe("le prix, la pastille et la fenêtre de la première ligne", () => {
  it("assez de sucre : la ligne est prête, et la fenêtre s'ouvre à son palier", () => {
    const state = player();
    const offer = choosableRow(state);
    if (offer === null) throw new Error("aucune ligne");
    expect(rowAffordable(state, offer)).toBe(true);
    expect(geneRowReady(state)).toBe(true);
    expect(firstRowChoice(state, true)).toBe(true);
    expect(firstRowChoice(state, false)).toBe(false);
    expect(discardedCount(offer)).toBe(offer.genes.length - BALANCE.geneGrid.perRow);
  });

  it("trop pauvre : ni pastille, ni fenêtre, le joueur n'y reste pas coincé", () => {
    const poor = player({ resources: { sugar: 0, bricks: 0, proteins: 0 } });
    expect(geneRowReady(poor)).toBe(false);
    expect(firstRowChoice(poor, true)).toBe(false);
  });

  it("la première ligne prise : plus de fenêtre", () => {
    const state = player({ tier: 4, mutations: ["swiftCilia", "thickWall"] });
    expect(firstRowChoice(state, true)).toBe(false);
  });

  it("tous les gènes pris : rien à choisir", () => {
    const all: MutationId[] = [1, 2, 3].flatMap((row) => rowGenes(row).slice(0, 2));
    const state = player({ tier: 12, mutations: all });
    expect(choosableRow(state)).toBeNull();
    expect(geneRowReady(state)).toBe(false);
    expect(geneGrid(state, []).map((row) => row.state)).toEqual(["done", "done", "done"]);
  });
});

describe("ce qu'attend une ligne fermée (G-38)", () => {
  it("le jour où elle s'ouvre, s'il est à venir", () => {
    const day = chapterDay(BALANCE.geneGrid.rowTiers[1] ?? 0);
    expect(rowOpensText(player({ tier: 4 }), 2, "fr")).toBe(`S’ouvre au jour ${String(day)}.`);
    expect(rowOpensText(player({ tier: 4 }), 2, "en")).toBe(`Opens on day ${String(day)}.`);
  });

  it("le jour passé, le chapitre qui l'ouvre", () => {
    const late = player({ tier: 4, now: T0 + 40 * DAY });
    expect(rowOpensText(late, 2, "fr")).toBe("S’ouvre au chapitre «\u00A0La lignée\u00A0».");
  });

  it("à son palier, la ligne du dessus encore à choisir", () => {
    const state = player({ tier: 12, mutations: ["swiftCilia", "thickWall"] });
    expect(rowOpensText(state, 3, "fr")).toBe("S’ouvre une fois la ligne du dessus choisie.");
    expect(rowsOpening(state, geneGrid(state, []), "fr")).toEqual({
      3: "S’ouvre une fois la ligne du dessus choisie.",
    });
  });
});

describe("les mots de la grille", () => {
  it("ce qui reste à toucher, et le bouton, écrits pour le nombre (G-35)", () => {
    expect(pickMoreText(2, 2, "fr")).toBeNull();
    expect(pickMoreText(2, 1, "fr")).toBeNull();
    expect(pickMoreText(2, 0, "fr")).toBe("Touchez un gène, ou jusqu’à 2.");
    expect(takeLabel(1, "fr")).toBe("Prendre ce gène");
    expect(takeLabel(2, "fr")).toBe("Prendre ces 2 gènes");
    expect(takeLabel(2, "en")).toBe("Take these 2 genes");
  });

  it("le trait et ce que dit le lecteur d'écran", () => {
    expect(traitWord(0, "fr")).toBe("1er trait");
    expect(traitWord(1, "fr")).toBe("2e trait");
    const state = player({ tier: 4, mutations: ["swiftCilia", "thickWall"] });
    const cells = geneGrid(state, []).flatMap((row) => row.cells);
    const label = (id: MutationId): string => {
      const cell = cells.find((entry) => entry.id === id);
      if (cell === undefined) throw new Error(id);
      return cellLabel(cell, "fr", geneEffectFact("fr", id).label);
    };
    expect(label("swiftCilia")).toBe("Cils vifs, pris, 1er trait. Récolte dans l’océan +15\u00A0%");
    expect(label("fastMetabolism")).toBe("Métabolisme rapide, écarté.");
    expect(label("thrift")).toBe("Économe, ligne fermée.");
  });

  it("le gène montré : celui qu'on a touché ; rien tant qu'une ligne attend ; sinon un gène pris", () => {
    const open = geneGrid(player(), []);
    expect(shownGene(open, "thrift")?.id).toBe("thrift");
    expect(shownGene(open, null)).toBeNull();
    const done = geneGrid(player({ tier: 4, mutations: ["swiftCilia", "thickWall"] }), []);
    expect(shownGene(done, null)?.id).toBe("swiftCilia");
  });

  it("la consigne, écrite pour le nombre", () => {
    expect(pickText(1, "fr")).toBe("Choisissez un gène.");
    expect(pickText(2, "fr")).toBe("Choisissez un gène, ou jusqu’à 2.");
    expect(pickText(2, "en")).toBe("Choose one gene, or up to 2.");
  });

  it("la dernière ligne prise annonce l'APEX, pas les autres", () => {
    const chosen = (row: number): GameEvent => ({
      type: "genesChosen",
      at: T0,
      row,
      genes: [],
      price: 0,
    });
    const all = player({ mutations: [1, 2, 3].flatMap((row) => rowGenes(row).slice(0, 2)) });
    expect(announcesApex([chosen(GENE_ROWS)], all)).toBe(true);
    expect(announcesApex([chosen(1)], all)).toBe(false);
    expect(announcesApex([], all)).toBe(false);
  });

  it("un seul gène de la dernière ligne n'annonce pas l'APEX, le second l'annonce", () => {
    const last = { type: "genesChosen", at: T0, row: GENE_ROWS, genes: [], price: 0 } as const;
    const before = [1, 2].flatMap((row) => rowGenes(row).slice(0, 2));
    const [one, two] = rowGenes(GENE_ROWS);
    if (one === undefined || two === undefined) throw new Error("ligne vide");
    expect(announcesApex([last], player({ mutations: [...before, one] }))).toBe(false);
    expect(announcesApex([last], player({ mutations: [...before, one, two] }))).toBe(true);
  });
});

describe("ce que la grille écrit sous ses lignes fermées", () => {
  // La vraie grille : ses lignes 1, 2 et 3 ; les consignes sont posées à la main.
  const grid = geneGrid(player(), []);

  it("une consigne qui se répète ne s'écrit qu'une fois, sous la première ligne qui la porte", () => {
    const after = "S’ouvre une fois la ligne du dessus choisie.";
    expect(grid.map((row) => row.row)).toEqual([1, 2, 3]);
    expect(rowNotes(grid, { 2: after, 3: after })).toEqual({ 2: after });
  });

  it("deux consignes différentes restent toutes deux", () => {
    expect(rowNotes(grid, { 2: "S’ouvre au jour 4.", 3: "S’ouvre au jour 9." })).toEqual({
      2: "S’ouvre au jour 4.",
      3: "S’ouvre au jour 9.",
    });
    expect(rowNotes(grid, {})).toEqual({});
  });
});
