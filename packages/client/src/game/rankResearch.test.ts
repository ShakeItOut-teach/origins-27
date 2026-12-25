import { DAY_MS, MICRO, applyOrder, closedRanks, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { afterEach, describe, expect, it } from "vitest";
import { countGesturesOn, pendingGestures } from "./gestures";
import {
  canResearch,
  followRankPath,
  levelPathText,
  openNeeds,
  rankStep,
  runningWhen,
  troopsOfRank,
  waitText,
} from "./rankResearch";
import { setScience } from "./text";
import type { Lang } from "./text";

/**
 * Les rangs des cellules filles (lot 3, ADR 0104, décision 6B) : le rang acquis, la recherche en
 * cours, ou le rang suivant avec ce qu'il demande, tels que le moteur les décide.
 */
const SEASON = 1_800_000_000_000;
const HOUR_MS = 3_600_000;

afterEach(() => {
  setScience(true);
  countGesturesOn(null);
});

/** Un joueur du palier donné (au jour 5 pour le palier 8), tous ses organites ouverts au niveau donné. */
function player(level: number, options: { tier?: number; rich?: boolean } = {}): PlayerState {
  const tier = options.tier ?? 8;
  const base = createPlayer(7, SEASON, SEASON + 4 * DAY_MS + HOUR_MS, { worldSeed: 27, slot: 4 });
  const levels = Object.fromEntries(
    ORGANELLE_IDS.map((id) => [id, BALANCE.organelles[id].tier <= tier ? level : 0]),
  ) as Record<OrganelleId, number>;
  const amount = (options.rich ?? true) ? 10 ** 6 * MICRO : 0;
  return {
    ...base,
    tier,
    organelles: { ...levels, nucleus: Math.max(1, level) },
    resources: { sugar: amount, bricks: amount, proteins: amount },
  };
}

function researched(state: PlayerState): PlayerState {
  const result = applyOrder(state, { type: "researchRank" }, state.now);
  if (!result.ok) throw new Error(`ordre refusé : ${result.error}`);
  return result.state;
}

/** Un rangement en mémoire, pour lire les gestes comptés. */
function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

describe("les cellules filles qu'un rang ouvre", () => {
  it("le rang 3 ouvre ses quatre cellules, jamais celles des 27 chemins", () => {
    expect(troopsOfRank(3)).toEqual(["rotifer", "tardigrade", "copepod", "salp"]);
    expect(troopsOfRank(1)).toEqual(["hunter", "armored", "swift"]);
  });
});

describe("où en est le joueur", () => {
  it("des organites trop bas : le rang 2 est offert, la liste de ce qui manque vient du moteur", () => {
    const step = rankStep(player(1));
    expect(step.kind).toBe("offer");
    if (step.kind !== "offer") return;
    expect(step.offer.rank).toBe(2);
    expect(step.offer.blocked).toBe("needsOrganelle");
    expect(step.offer.missing.map((need) => need.organelle)).toContain("reticulum");
    expect(canResearch(step)).toBe(false);
  });

  it("tout au bon niveau, assez de ressources : la recherche peut partir", () => {
    const step = rankStep(player(4));
    expect(canResearch(step)).toBe(true);
  });

  it("tout au bon niveau mais pauvre : elle ne part pas, le prix le dira", () => {
    const step = rankStep(player(4, { rich: false }));
    expect(step.kind === "offer" && step.poor).toBe(true);
    expect(canResearch(step)).toBe(false);
  });

  it("une recherche lancée : son rang et son heure de fin", () => {
    const going = researched(player(4));
    const step = rankStep(going);
    expect(step).toEqual({ kind: "running", rank: 2, endsAt: going.rankResearch?.endsAt });
    expect(canResearch(step)).toBe(false);
  });

  it("tous les rangs acquis : plus rien à rechercher", () => {
    expect(rankStep({ ...player(20), troopRank: 5 })).toEqual({ kind: "all" });
  });

  it("le temps qui reste et l'heure de fin, dans la langue du joueur", () => {
    expect(runningWhen(SEASON + 5 * HOUR_MS + 12 * 60_000, SEASON, "fr", "UTC")).toBe(
      "5 h 12 · fin vers 13:12",
    );
  });
});

describe("un organite encore fermé, dit sans son nom (F-03, ADR 0200)", () => {
  const wait = (closed: readonly OrganelleId[], day: number, huntsWon: number, lang: Lang) => {
    const base = createPlayer(7, SEASON, SEASON + (day - 1) * DAY_MS, { worldSeed: 27, slot: 4 });
    const state = { ...base, tier: 4, counters: { ...base.counters, huntsWon } };
    const missing = closed.map((organelle) => ({ organelle, level: 8 }));
    return waitText(openNeeds(missing, state), lang);
  };
  const wall = ["wall"] as const;
  const all = ["wall", "receptor", "junctions"] as const;

  it("ce qu'attend un organite encore fermé : son jour, la chasse, au singulier et au pluriel", () => {
    expect([wait(wall, 1, 1, "fr"), wait(all, 1, 1, "fr")]).toEqual([
      "Un organite nécessaire s’ouvre au jour 2.",
      "Les organites nécessaires seront tous ouverts au jour 9.",
    ]);
    expect([wait(wall, 1, 0, "fr"), wait(all, 1, 0, "fr")]).toEqual([
      "Un organite nécessaire s’ouvre dès le jour 2, après une première chasse gagnée.",
      "Les organites nécessaires seront tous ouverts dès le jour 9, après une première chasse gagnée.",
    ]);
    expect([wait(wall, 5, 0, "fr"), wait(all, 10, 0, "fr")]).toEqual([
      "Un organite nécessaire s’ouvre après une première chasse gagnée.",
      "Les organites nécessaires seront tous ouverts après une première chasse gagnée.",
    ]);
  });

  it("les mêmes en anglais ; rien quand aucun organite n'est fermé", () => {
    expect([wait(wall, 1, 1, "en"), wait(all, 1, 1, "en")]).toEqual([
      "One required organelle opens on day 2.",
      "The required organelles will all be open on day 9.",
    ]);
    expect([wait(wall, 1, 0, "en"), wait(all, 1, 0, "en")]).toEqual([
      "One required organelle opens from day 2, after a first hunt won.",
      "The required organelles will all be open from day 9, after a first hunt won.",
    ]);
    expect([wait(wall, 5, 0, "en"), wait(all, 10, 0, "en")]).toEqual([
      "One required organelle opens after a first hunt won.",
      "The required organelles will all be open after a first hunt won.",
    ]);
    expect([wait(["nursery"], 1, 0, "fr"), wait([], 1, 0, "fr")]).toEqual([null, null]);
  });
});

describe("au Centrosome, sous chaque niveau fermé, le chemin de sa recherche (F-03, ADR 0131)", () => {
  /** Le premier niveau fermé du joueur, tel que le moteur le donne. */
  const first = (state: PlayerState) => {
    const level = closedRanks(state)[0];
    if (level === undefined) throw new Error("aucun niveau fermé");
    return level;
  };

  it("dit le chemin : la recherche, au Réticulum nommé dans les mots du joueur", () => {
    setScience(false);
    expect(levelPathText(first(player(1)), player(1).now, "fr")).toBe(
      "Cellules filles de niveau 2\u00A0: recherche au Réticulum",
    );
    setScience(true);
    expect(levelPathText(first(player(1)), player(1).now, "en")).toBe(
      "Level 2 daughter cells: research at the Rough reticulum",
    );
  });

  it("chaque niveau fermé dit le sien ; celui qu'on recherche dit le temps qui reste", () => {
    const state = researched(player(4));
    const levels = closedRanks(state);
    expect(levelPathText(levels[0] ?? first(state), state.now, "fr")).toMatch(
      /^Cellules filles de niveau 2\s: recherche en cours, /,
    );
    expect(levelPathText(levels[1] ?? first(state), state.now, "fr")).toMatch(
      /^Cellules filles de niveau 3\s: recherche au /,
    );
  });

  it("touché, il est compté (règle C-17), puis mène à la recherche", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const steps: string[] = [];
    followRankPath(() => steps.push("research"));
    expect(steps).toEqual(["research"]);
    expect(pendingGestures(shelf)).toEqual({ rankPathLink: 1 });
  });
});
