// Les rangs des cellules filles (lot 3, ADR 0104, décision 6B) : chaque rang demande des organites
// au bon niveau, puis une recherche au Réticulum, une à la fois, dans l'ordre. Plus de date.
import { BALANCE, ORGANELLE_IDS, UNLOCKS } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  capacity,
  createPlayer,
  deserializeState,
  orderTier,
  rankNeeds,
  rankResearchOffer,
  serializeState,
  troopShown,
} from "./index";
import type { PlayerState } from "./index";
import { researchMs } from "./buildings";

const SEASON = 1_800_000_000_000;
const HOUR_MS = 3_600_000;
const RESEARCH = { type: "researchRank" } as const;

const RANKS_TIER = orderTier("researchRank");

function player(level: number, tier = 8): PlayerState {
  const day = tier >= 8 ? 5 : 4;
  const base = createPlayer(7, SEASON, SEASON + (day - 1) * DAY_MS + HOUR_MS, {
    worldSeed: 27,
    slot: 4,
  });
  const levels = Object.fromEntries(
    ORGANELLE_IDS.map((id) => [id, BALANCE.organelles[id].tier <= tier ? level : 0]),
  ) as Record<OrganelleId, number>;
  return {
    ...base,
    tier,
    counters: { ...base.counters, harvests: 10, organellesBuilt: 4, mutationsChosen: 1 },
    organelles: { ...levels, nucleus: 1 },
    resources: { sugar: 10 ** 6 * MICRO, bricks: 10 ** 6 * MICRO, proteins: 10 ** 5 * MICRO },
    shieldUntil: SEASON + 20 * DAY_MS,
    nextRaidAt: SEASON + 25 * DAY_MS,
  };
}

function sent(state: PlayerState): PlayerState {
  const result = applyOrder(state, RESEARCH, state.now);
  if (!result.ok) throw new Error(`ordre refusé : ${result.error}`);
  return result.state;
}

describe("les rangs des cellules filles (lot 3)", () => {
  it("la table : les rangs 2 à 5, l'armée toujours demandée, les prix et durées du lot 3", () => {
    expect(BALANCE.troopRanks.map((entry) => [entry.rank, entry.level, entry.hours])).toEqual([
      [2, 4, 1],
      [3, 8, 24],
      [4, 12, 36],
      [5, 16, 48],
    ]);
    for (const entry of BALANCE.troopRanks) {
      expect(entry.organelles).toEqual(expect.arrayContaining(["nursery", "reticulum"]));
    }
    for (const troop of Object.values(BALANCE.troops)) {
      if (troop.rank >= 2) expect(troop.tier).toBe(RANKS_TIER);
    }
  });

  it("le rang 1 est toujours acquis ; une partie neuve n'a rien recherché", () => {
    const state = player(1);
    expect(state.troopRank).toBe(1);
    expect(state.rankResearch).toBeNull();
    expect(troopShown(state, "hunter")).toBe(true);
    expect(troopShown({ ...state, mutations: ["digestivePouch", "harpoon"] }, "toxic")).toBe(false);
  });

  it("le refus nomme les organites du rang suivant qui ne sont pas au niveau", () => {
    const state = {
      ...player(4),
      organelles: { ...player(4).organelles, symbiosome: 3, nursery: 2 },
    };
    expect(applyOrder(state, RESEARCH, state.now)).toEqual({
      ok: false,
      error: "needsOrganelle",
      missing: [
        { organelle: "nursery", level: 4 },
        { organelle: "symbiosome", level: 4 },
      ],
    });
    const bare = { ...state, organelles: { ...state.organelles, reticulum: 0 } };
    expect(applyOrder(bare, RESEARCH, bare.now)).toEqual({
      ok: false,
      error: "needsOrganelle",
      missing: [{ organelle: "reticulum", level: 1 }],
    });
    const early = player(4, RANKS_TIER - 1);
    expect(applyOrder(early, RESEARCH, early.now)).toEqual({ ok: false, error: "locked" });
  });

  it("lancée, elle est payée d'avance ; une seule à la fois ; elle s'achève à son heure, une fois", () => {
    const state = player(4);
    const offer = rankResearchOffer(state);
    expect(offer).toMatchObject({ rank: 2, blocked: null, missing: [] });
    expect(offer.cost).toEqual({ sugar: 200 * MICRO, bricks: 200 * MICRO, proteins: 50 * MICRO });
    const going = sent(state);
    expect(going.resources.sugar).toBe(state.resources.sugar - 200 * MICRO);
    expect(going.resources.proteins).toBe(state.resources.proteins - 50 * MICRO);
    expect(going.rankResearch).toEqual({ rank: 2, endsAt: state.now + offer.durationMs });
    expect(applyOrder(going, RESEARCH, going.now)).toEqual({ ok: false, error: "researching" });
    // À part des évolutions : le Plasmide reste libre.
    expect(going.research).toBeNull();
    const before = advance(going, going.now + offer.durationMs - 1).state;
    expect(before.troopRank).toBe(1);
    const done = advance(going, going.now + offer.durationMs);
    expect(done.state.troopRank).toBe(2);
    expect(done.state.rankResearch).toBeNull();
    expect(done.events.filter((event) => event.type === "troopRankDone")).toEqual([
      { type: "troopRankDone", at: going.now + offer.durationMs, rank: 2 },
    ]);
    const later = advance(done.state, done.state.now + DAY_MS);
    expect(later.events.some((event) => event.type === "troopRankDone")).toBe(false);
    expect(troopShown({ ...done.state, mutations: ["digestivePouch", "harpoon"] }, "toxic")).toBe(
      true,
    );
  });

  it("en une fois ou par étapes, la même partie : le temps ne recule jamais", () => {
    const going = sent(player(4));
    const end = going.now + 2 * HOUR_MS;
    const once = advance(going, end).state;
    const steps = advance(advance(going, going.now + HOUR_MS / 3).state, end).state;
    expect(steps).toEqual(once);
  });

  it("le Réticulum accélère la recherche ; les rangs suivent leur ordre jusqu'au rang 5", () => {
    const four = rankResearchOffer(player(4));
    expect(four.durationMs).toBe(researchMs(player(4), HOUR_MS));
    expect(four.durationMs).toBeLessThan(HOUR_MS);
    const rich = player(16);
    expect(rankResearchOffer(rich).durationMs).toBeLessThan(four.durationMs);
    expect(rankResearchOffer({ ...rich, troopRank: 2 })).toMatchObject({ rank: 3, blocked: null });
    expect(rankResearchOffer({ ...rich, troopRank: 4 }).cost.sugar).toBe(100_000 * MICRO);
    const top = { ...rich, troopRank: 5 };
    expect(rankResearchOffer(top).blocked).toBe("maxLevel");
    expect(applyOrder(top, RESEARCH, top.now)).toEqual({ ok: false, error: "maxLevel" });
  });

  it("la première Vacuole qui contient l'ATP du rang 5 en contient aussi les protéines, sans gène ni bonus (ADR 0274)", () => {
    const holding = (vacuole: number): PlayerState => {
      const base = player(0);
      return {
        ...base,
        now: SEASON + 12 * DAY_MS,
        organelles: { ...base.organelles, nucleus: vacuole - 1, vacuole },
      };
    };
    const { cost } = rankResearchOffer({ ...player(16), troopRank: 4 });
    const levels = Array.from({ length: 20 }, (_, index) => index + 1);
    const first = levels.find((level) => capacity(holding(level), "sugar") >= cost.sugar) ?? 0;
    expect(first).toBe(12);
    expect(capacity(holding(first - 1), "sugar")).toBeLessThan(cost.sugar);
    expect(capacity(holding(first), "proteins")).toBeGreaterThan(cost.proteins);
  });

  it("une recherche du rang 5 lancée à l'ancien prix, relue, ne reprend rien et donne le rang 5 (C-16, ADR 0274)", () => {
    const formerProteins = 4000 * MICRO;
    const ready = { ...player(16), troopRank: 4 };
    const endsAt = ready.now + rankResearchOffer(ready).durationMs;
    const launched = {
      ...ready,
      resources: { sugar: 0, bricks: 0, proteins: 5000 * MICRO - formerProteins },
      rankResearch: { rank: 5, endsAt },
    };
    const read = deserializeState(serializeState(launched));
    expect(read.rankResearch).toEqual({ rank: 5, endsAt });
    expect(read.resources.proteins).toBe(1000 * MICRO);
    const done = advance(read, endsAt).state;
    expect(done.troopRank).toBe(5);
    expect(done.rankResearch).toBeNull();
    expect(done.resources.proteins).toBeGreaterThanOrEqual(1000 * MICRO);
    expect(deserializeState(serializeState(done)).troopRank).toBe(5);
  });

  it("avec de quoi payer l'ancien prix du rang 5 seulement, la recherche ne part pas (ADR 0274)", () => {
    const short = { ...player(16), troopRank: 4 };
    const { cost } = rankResearchOffer(short);
    const holds = (proteins: number) => ({
      ...short,
      resources: { ...short.resources, proteins },
    });
    expect(applyOrder(holds(4000 * MICRO), RESEARCH, short.now)).toEqual({
      ok: false,
      error: "insufficient",
    });
    expect(sent(holds(cost.proteins)).resources.proteins).toBe(0);
  });

  it("sans de quoi payer, rien n'est pris", () => {
    const state = { ...player(4), resources: { sugar: 10 ** 6 * MICRO, bricks: 0, proteins: 0 } };
    expect(applyOrder(state, RESEARCH, state.now)).toEqual({ ok: false, error: "insufficient" });
  });

  it("faire naître une cellule d'un rang pas acquis : le refus dit le chemin", () => {
    const state = { ...player(4), mutations: ["digestivePouch", "harpoon", "swarming"] as const };
    const order = { type: "trainTroop", troop: "rotifer", count: 1 } as const;
    // Rang 3 : les organites du rang 2 sont au niveau 4, ceux du rang 3 demandent le niveau 8.
    expect(rankNeeds(state, 3)).toEqual([
      { organelle: "nursery", level: 8 },
      { organelle: "reticulum", level: 8 },
      { organelle: "wall", level: 8 },
      { organelle: "vacuole", level: 8 },
    ]);
    expect(applyOrder(state, order, state.now)).toEqual({
      ok: false,
      error: "needsOrganelle",
      missing: rankNeeds(state, 3),
    });
    // Les organites au niveau, il ne reste que les recherches : la cellule n'est pas encore ouverte.
    const built = { ...player(8), mutations: state.mutations };
    expect(rankNeeds(built, 3)).toEqual([]);
    expect(applyOrder(built, order, built.now)).toEqual({ ok: false, error: "locked" });
    const ranked = { ...built, troopRank: 3 };
    expect(applyOrder(ranked, order, ranked.now).ok).toBe(true);
  });

  it("sous son palier, une cellule d'un rang plus haut est fermée, sans chemin à montrer", () => {
    const early = {
      ...player(4, RANKS_TIER - 1),
      mutations: ["digestivePouch", "harpoon", "swarming"] as const,
    };
    const order = { type: "trainTroop", troop: "rotifer", count: 1 } as const;
    expect(BALANCE.troops.rotifer.tier).toBeGreaterThan(early.tier);
    expect(applyOrder(early, order, early.now)).toEqual({ ok: false, error: "locked" });
  });

  it("aucun jour n'est demandé : au palier des cellules filles, dès le jour 1 (ADR 0200)", () => {
    const base = player(4, RANKS_TIER);
    const now = SEASON + HOUR_MS;
    const first = { ...base, now, energyAt: now, firstHour: null };
    const going = sent(first);
    expect(going.tier).toBe(RANKS_TIER);
    const done = advance(going, now + rankResearchOffer(first).durationMs).state;
    expect(done.troopRank).toBe(2);
    const order = { type: "trainTroop", troop: "toxic", count: 1 } as const;
    expect(applyOrder(done, order, done.now).ok).toBe(true);
    expect(RANKS_TIER).toBe(orderTier("trainTroop"));
    for (const unlock of UNLOCKS.filter(({ tier }) => tier <= RANKS_TIER)) {
      expect(unlock.minDay).toBeNull();
    }
    expect(applyOrder(done, { type: "drill", power: "fury" }, done.now)).toEqual({
      ok: false,
      error: "locked",
    });
  });
});
