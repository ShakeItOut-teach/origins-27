import { APEX_LINEAGES, BALANCE, ORGANELLE_IDS, UNLOCKS } from "@o27/data";
import type { MutationId, OrganelleId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  apexArrivals,
  apexLineage,
  apexOffer,
  applyOrder,
  createPlayer,
  deserializeState,
  maxLevelOf,
  partyOf,
  serializeState,
  troopShown,
} from "./index";
import type { PlayerState } from "./index";
import { SAVE_V26 } from "./saves.fixture";
import { boostsKept } from "./boost";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const RULES = BALANCE.apex;
const TOP = RULES.allBuildingsLevel;

/** Les quatorze organites au niveau que l'APEX demande. */
const ALL_AT_TOP = Object.fromEntries(ORGANELLE_IDS.map((id) => [id, TOP])) as Record<
  OrganelleId,
  number
>;

/** Un joueur prêt à sortir des eaux, à une heure du jour demandé. */
function player(day: number, patch: Partial<PlayerState> = {}): PlayerState {
  const now = SEASON + (day - 1) * DAY_MS + HOUR;
  const base = createPlayer(7, SEASON, now, { worldSeed: 27, slot: 4 });
  return advance(
    {
      ...base,
      tier: 9,
      zone: 3,
      counters: {
        ...base.counters,
        harvests: 10,
        organellesBuilt: 4,
        mutationsChosen: 1,
        mapHarvests: 5,
        huntsWon: 1,
      },
      mutations: ["thrift"],
      organelles: ALL_AT_TOP,
      resources: { sugar: 10 ** 12, bricks: 10 ** 12, proteins: 10 ** 12 },
      troops: partyOf({ hunter: 20 }),
      shieldUntil: now + 40 * DAY_MS,
      nextRaidAt: now + 40 * DAY_MS,
      ...patch,
    },
    now,
  ).state;
}

describe("palier 12 : la course à l'APEX", () => {
  it("s'ouvre avec le palier 11, sans date à lui (2A) : niveaux jusqu'à 20, sortie des eaux", () => {
    const predation: MutationId[] = ["voracity", "harpoon", "swarming"];
    expect(UNLOCKS.find((unlock) => unlock.tier === RULES.tier)?.minDay).toBeNull();
    const before = player(16, { mutations: predation });
    expect(before.tier).toBe(10);
    expect(apexOffer(before).blocked).toBe("locked");
    expect(applyOrder(before, { type: "leaveWater" }, before.now)).toEqual({
      ok: false,
      error: "locked",
    });
    const open = player(17, { mutations: predation });
    expect(open.tier).toBe(12);
    expect(maxLevelOf(open, "vacuole")).toBe(20);
    // Le rang 5 vient de la recherche au Réticulum (lot 3), plus d'une date.
    expect(troopShown(open, "eurypterid")).toBe(false);
    expect(troopShown({ ...before, troopRank: 5 }, "eurypterid")).toBe(true);
    expect(apexOffer(open).blocked).toBeNull();
  });

  it("il faut la zone éclairée et les quatorze organites au niveau 20", () => {
    const state = player(22);
    expect(TOP).toBe(20);
    expect(apexOffer(state)).toMatchObject({ blocked: null, missing: [] });
    expect(apexOffer({ ...state, zone: 2 }).blocked).toBe("zoneClosed");
  });

  it("un seul organite sous le niveau 20 : refusé, et le refus nomme ce qui manque", () => {
    const state = player(22);
    const low = { ...state, organelles: { ...state.organelles, nucleus: TOP - 1 } };
    const missing = [{ organelle: "nucleus", level: TOP }];
    expect(apexOffer(low)).toMatchObject({ blocked: "needsOrganelle", missing });
    expect(applyOrder(low, { type: "leaveWater" }, state.now)).toEqual({
      ok: false,
      error: "needsOrganelle",
      missing,
    });
  });

  it("le refus nomme tous ceux qui manquent, le moins avancé d'abord, puis l'ordre de la table", () => {
    const state = player(22);
    const organelles = { ...state.organelles, ribosome: 17, plasmid: 12, nucleus: 19, cilia: 17 };
    expect(apexOffer({ ...state, organelles }).missing).toEqual([
      { organelle: "plasmid", level: TOP },
      { organelle: "cilia", level: TOP },
      { organelle: "ribosome", level: TOP },
      { organelle: "nucleus", level: TOP },
    ]);
  });

  it("le niveau bâti compte : un chantier en cours vers le 20 ne suffit pas", () => {
    const state = player(22);
    const organelles = { ...state.organelles, vacuole: TOP - 1 };
    const building = {
      ...state,
      organelles,
      construction: {
        organelle: "vacuole" as const,
        toLevel: TOP,
        endsAt: state.now + HOUR,
        durationMs: HOUR,
        helped: false,
      },
    };
    expect(apexOffer(building)).toMatchObject({
      blocked: "needsOrganelle",
      missing: [{ organelle: "vacuole", level: TOP }],
    });
  });

  it("l'ordre des refus : palier, sortie en cours, zone, puis organites", () => {
    const state = player(22);
    const low = { ...state, organelles: { ...state.organelles, nucleus: 1 } };
    expect(apexOffer({ ...low, tier: 11 })).toMatchObject({ blocked: "locked", missing: [] });
    expect(apexOffer({ ...low, apex: { endsAt: state.now + HOUR, place: 0 } }).blocked).toBe(
      "busy",
    );
    expect(apexOffer({ ...low, zone: 2 })).toMatchObject({ blocked: "zoneClosed", missing: [] });
    expect(apexOffer(low).blocked).toBe("needsOrganelle");
  });

  it("au-delà, de très grosses réserves", () => {
    const state = player(22);
    const poor = { ...state, resources: { sugar: 0, bricks: 0, proteins: 0 } };
    expect(applyOrder(poor, { type: "leaveWater" }, state.now)).toEqual({
      ok: false,
      error: "insufficient",
    });
    expect(apexOffer(state).cost.sugar).toBe(RULES.cost.sugar * MICRO);
  });

  it("sortir des eaux prend un jour ; à l'arrivée, la place est fixée, sans coffre (ADR 0115)", () => {
    const state = player(21);
    const sent = applyOrder(state, { type: "leaveWater" }, state.now);
    if (!sent.ok) throw new Error("sortie refusée");
    const endsAt = state.now + RULES.hours * HOUR;
    expect(sent.state.apex).toEqual({ endsAt, place: 0 });
    expect(sent.state.resources.sugar).toBe(state.resources.sugar - RULES.cost.sugar * MICRO);
    expect(applyOrder(sent.state, { type: "leaveWater" }, state.now)).toEqual({
      ok: false,
      error: "busy",
    });
    expect(deserializeState(serializeState(sent.state))).toEqual(sent.state);
    expect(advance(sent.state, endsAt - 1).state.apex?.place).toBe(0);
    const landed = advance(sent.state, endsAt);
    // Parti le premier jour possible : il arrive parmi les tout premiers.
    const place = landed.state.apex?.place ?? 0;
    expect(place).toBeGreaterThanOrEqual(1);
    expect(place).toBeLessThanOrEqual(5);
    expect(landed.events).toContainEqual({
      type: "apexReached",
      at: endsAt,
      place,
      lineage: apexLineage(state),
    });
    // Le coffre de l'APEX a disparu (ADR 0115, décision 1) : ni coffre, ni boost. Le jour passé,
    // la ligue peut en donner un ; celui de l'APEX n'existe plus.
    expect(landed.state.chests.some((chest) => chest.kind === "apex")).toBe(false);
    expect(
      landed.events.some((event) => event.type === "chestEarned" && event.kind === "apex"),
    ).toBe(false);
    expect(boostsKept(landed.state)).toBe(boostsKept(sent.state));
    expect(deserializeState(serializeState(landed.state))).toEqual(landed.state);
    // Une seule fois : le temps qui passe ne le fait pas arriver de nouveau.
    const later = advance(landed.state, endsAt + DAY_MS);
    expect(later.events.some((event) => event.type === "apexReached")).toBe(false);
  });

  it("les organismes simulés sortent des eaux jour après jour : plus on tarde, plus on est loin", () => {
    const state = player(21);
    const start = SEASON + (RULES.simulated.firstDay - 1) * DAY_MS;
    expect(apexArrivals(state, start - 1)).toBe(0);
    expect(apexArrivals(state, start + DAY_MS)).toBeGreaterThan(RULES.simulated.perDay - 5);
    expect(apexArrivals(state, start + 3 * DAY_MS)).toBeGreaterThan(
      apexArrivals(state, start + DAY_MS),
    );
    const late = player(26);
    const sent = applyOrder(late, { type: "leaveWater" }, late.now);
    if (!sent.ok) throw new Error("sortie refusée");
    const landed = advance(sent.state, sent.state.apex?.endsAt ?? 0).state;
    // Parti au jour 26, il arrive derrière tous ceux du jour 25 : hors des dix premiers.
    expect(landed.apex?.place).toBeGreaterThan(RULES.simulated.perDay);
  });

  it("la place des premiers arrivés, sans date : elle compte les organismes simulés déjà sortis", () => {
    const land = (state: PlayerState): PlayerState => {
      const sent = applyOrder(state, { type: "leaveWater" }, state.now);
      if (!sent.ok) throw new Error("sortie refusée");
      return advance(sent.state, sent.state.apex?.endsAt ?? 0).state;
    };
    // Tout au niveau 20 dès le jour 18 : il prend pied avant le premier organisme simulé.
    const early = land(player(18));
    expect(early.apex?.place).toBe(1);
    expect(early.chests.some((entry) => entry.kind === "apex")).toBe(false);
    // Tout au rang 20 au jour 25, le jour du grand pilleur avec six gènes (ADR 0108 12A, ADR
    // 0112) : il prend pied au jour 26, avec les premiers organismes simulés, parmi les dix premiers.
    const due = player(25);
    const landed = land(due);
    const place = apexArrivals(due, due.now + RULES.hours * HOUR) + 1;
    expect(landed.apex?.place).toBe(place);
    expect(place).toBeGreaterThan(1);
    expect(place).toBeLessThanOrEqual(10);
    // Au jour 26, le jour du joueur présent : il prend pied au jour 27, dans les cinquante premiers.
    const present = land(player(26)).apex?.place ?? 0;
    expect(present).toBeGreaterThan(10);
    expect(present).toBeLessThanOrEqual(50);
  });

  it("un coffre de l'APEX gagné avant l'ADR 0115 reste au joueur : la partie se relit, il s'ouvre", () => {
    // Une partie de la version 26, sortie des eaux à la 3e place, son coffre encore fermé.
    const chest = {
      kind: "apex",
      at: SEASON + 25 * DAY_MS,
      level: 3,
      sugar: 12_000 * MICRO,
      bricks: 9_000 * MICRO,
      proteins: 1_800 * MICRO,
      energy: 0,
      boosts: 12,
    };
    const raw = JSON.parse(SAVE_V26) as Record<string, unknown>;
    const save = JSON.stringify({
      ...raw,
      apex: { endsAt: chest.at, place: 3 },
      chests: [chest],
    });
    const state = deserializeState(save);
    expect(state.apex).toEqual({ endsAt: chest.at, place: 3 });
    expect(state.chests).toEqual([chest]);
    const opened = applyOrder(state, { type: "openReward", index: 0 }, state.now);
    if (!opened.ok) throw new Error("coffre refusé");
    expect(opened.state.chests).toEqual([]);
    expect(opened.state.resources.sugar).toBe(state.resources.sugar + chest.sugar);
    expect(boostsKept(opened.state)).toBe(boostsKept(state) + chest.boosts);
  });

  it("la lignée de la terre ferme suit les gènes du joueur", () => {
    const base = player(21);
    const with_ = (mutations: MutationId[]) => apexLineage({ ...base, mutations });
    expect(with_(["digestivePouch", "harpoon", "swarming"])).toBe("tyrannosaur");
    expect(with_(["digestivePouch", "harpoon", "flagellum"])).toBe("dromaeosaur");
    expect(with_(["thickWall", "armorPlates", "dormancy"])).toBe("ankylosaur");
    expect(with_(["thickWall", "armorPlates", "digestivePouch"])).toBe("triceratops");
    expect(with_(["swiftCilia", "quickDivision", "flagellum"])).toBe("pterosaur");
    expect(with_(["fastMetabolism", "voracity", "thrift"])).toBe("brachiosaur");
    for (const lineage of [with_([]), with_(["thrift"])]) expect(APEX_LINEAGES).toContain(lineage);
  });
});
