import { BALANCE, EVOLUTION_IDS, RESOURCE_IDS, SEASON_DAYS } from "@o27/data";
import type { EvolutionId, Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  SAVE_VERSION,
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  capacity,
  cellPower,
  createPlayer,
  deserializeState,
  evolutionBonus,
  evolutionPercent,
  nextOpening,
  researchOffer,
  seasonCalendar,
  serializeState,
} from "./index";
import type { OrderErrorCode, PlayerState } from "./index";
import { curvedBonus, evolutionBelow } from "./evolutions";
import { withSingleSorties } from "./save-former.fixture";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const RULES = BALANCE.research;
const WORLD = { worldSeed: 27, slot: 4 };

/**
 * Un joueur riche du palier 7 (quatrième jour), avec un Plasmide (qui exprime les évolutions,
 * ADR 0104) et un Noyau du niveau demandé.
 */
function player(plasmid = 1, tier = 7): PlayerState {
  const now = SEASON + 3 * DAY_MS + HOUR;
  const base = createPlayer(7, SEASON, now, WORLD);
  return advance(
    {
      ...base,
      tier,
      counters: {
        ...base.counters,
        harvests: 10,
        organellesBuilt: 4,
        mutationsChosen: 1,
        mapHarvests: 5,
        huntsWon: 1,
      },
      mutations: ["thrift"],
      organelles: { ...base.organelles, mitochondrion: 2, vacuole: 5, nucleus: plasmid, plasmid },
      resources: { sugar: 650 * MICRO, bricks: 650 * MICRO, proteins: 400 * MICRO },
      shieldUntil: now + 20 * DAY_MS,
      nextRaidAt: now + 25 * DAY_MS,
    },
    now,
  ).state;
}

function refusal(state: PlayerState, order: Order, now: number): OrderErrorCode | null {
  const result = applyOrder(state, order, now);
  return result.ok ? null : result.error;
}

function ok(state: PlayerState, order: Order, now: number): PlayerState {
  const result = applyOrder(state, order, now);
  if (!result.ok) throw new Error(`ordre refusé : ${result.error}`);
  return result.state;
}

function linesOpen(state: PlayerState): PlayerState {
  const evolutions = { ...state.evolutions };
  for (const id of EVOLUTION_IDS) evolutions[id] = BALANCE.research.openLevel;
  return { ...state, evolutions };
}

/** Un joueur du même palier dans un autre monde : sa graine de monde change, rien d'autre. */
function inWorld(worldSeed: number, plasmid = 1): PlayerState {
  return { ...player(plasmid), worldSeed };
}

describe("sans tirage de saison (RJ-03, ADR 0069)", () => {
  it("dans tous les mondes, les quinze évolutions s'expriment", () => {
    for (let worldSeed = 0; worldSeed <= 40; worldSeed++) {
      const ready = linesOpen(inWorld(worldSeed));
      for (const id of EVOLUTION_IDS) {
        const state = { ...ready, evolutions: { ...ready.evolutions, [id]: 0 } };
        expect(researchOffer(state, id).blocked).toBeNull();
        expect(refusal(state, { type: "research", evolution: id }, state.now)).toBeNull();
      }
    }
  });

  it("dans tous les mondes, une évolution donne le même effet : aucune n'est favorisée", () => {
    for (let worldSeed = 0; worldSeed <= 40; worldSeed++) {
      for (const id of EVOLUTION_IDS) {
        const base = inWorld(worldSeed);
        const state = { ...base, evolutions: { ...base.evolutions, [id]: 3 } };
        const { stat } = BALANCE.evolutions[id];
        // Le même bonus que dans le monde 27, celui de la règle commune.
        expect(evolutionPercent(state, stat)).toBe(evolutionBonus(id, 3));
        expect(evolutionPercent({ ...state, worldSeed: 27 }, stat)).toBe(evolutionBonus(id, 3));
        expect(evolutionBonus(id, 3)).not.toBe(0);
      }
    }
  });
});

describe("exprimer une évolution", () => {
  it("demande le palier 7, un Plasmide et de quoi payer", () => {
    const id: EvolutionId = "venom";
    const order: Order = { type: "research", evolution: id };
    const state = player();
    expect(
      refusal({ ...state, tier: 6, seasonStart: state.now - 2 * DAY_MS }, order, state.now),
    ).toBe("locked");
    expect(
      refusal({ ...state, organelles: { ...state.organelles, plasmid: 0 } }, order, state.now),
    ).toBe("needsOrganelle");
    expect(
      refusal({ ...state, resources: { sugar: 0, bricks: 0, proteins: 0 } }, order, state.now),
    ).toBe("insufficient");
  });

  it("coûte, dure, puis s'exprime ; le Plasmide n'en mène qu'une à la fois", () => {
    const id: EvolutionId = "shell";
    const state = player();
    const offer = researchOffer(state, id);
    expect(offer.toLevel).toBe(1);
    expect(offer.durationMs).toBe(BALANCE.evolutions[id].seconds * 1000);
    const started = ok(state, { type: "research", evolution: id }, state.now);
    expect(started.resources.proteins).toBe(state.resources.proteins - offer.cost.proteins);
    expect(started.research).toEqual({
      evolution: id,
      toLevel: 1,
      endsAt: state.now + offer.durationMs,
    });
    expect(refusal(started, { type: "research", evolution: "venom" }, state.now)).toBe(
      "researching",
    );
    expect(advance(started, state.now + offer.durationMs - 1).state.evolutions[id]).toBe(0);
    const done = advance(started, state.now + offer.durationMs);
    expect(done.state.evolutions[id]).toBe(1);
    expect(done.state.research).toBeNull();
    expect(done.events).toContainEqual({
      type: "evolutionDone",
      at: state.now + offer.durationMs,
      evolution: id,
      level: 1,
    });
    expect(deserializeState(serializeState(started))).toEqual(started);
  });

  it("chaque niveau coûte plus et dure plus ; le Plasmide doit suivre, le Réticulum accélère", () => {
    const id: EvolutionId = "shell";
    const one = { ...player(1), evolutions: { ...player(1).evolutions, [id]: 1 } };
    expect(researchOffer(one, id).blocked).toBe("needsOrganelle");
    const three = { ...player(3), evolutions: { ...player(3).evolutions, [id]: 1 } };
    const first = researchOffer(player(3), id);
    const second = researchOffer(three, id);
    expect(second.blocked).toBeNull();
    expect(second.cost.sugar).toBeGreaterThan(first.cost.sugar);
    expect(second.durationMs).toBeGreaterThan(first.durationMs);
    // Le Plasmide ne fait pas aller plus vite : c'est le Réticulum qui accélère.
    expect(first.durationMs).toBe(researchOffer(player(1), id).durationMs);
    const lab = { ...player(3), organelles: { ...player(3).organelles, reticulum: 3 } };
    expect(researchOffer(lab, id).durationMs).toBeLessThan(first.durationMs);
    const top = { ...player(5), evolutions: { ...player(5).evolutions, [id]: RULES.maxLevel } };
    expect(researchOffer(top, id).blocked).toBe("maxLevel");
    // Même le dernier niveau reste payable, au Noyau, à la Vacuole et au Plasmide du plus haut rang.
    const last = {
      ...player(5),
      organelles: {
        ...player(5).organelles,
        vacuole: RULES.maxLevel,
        nucleus: RULES.maxLevel,
        plasmid: RULES.maxLevel,
      },
      evolutions: { ...player(5).evolutions, [id]: RULES.maxLevel - 1 },
    };
    expect(researchOffer(last, id).blocked).toBeNull();
    // Sans évolution Réserve : chaque ressource du prix tient dans la réserve (ADR 0145, 21/12).
    for (const resource of RESOURCE_IDS) {
      expect(researchOffer(last, id).cost[resource], resource).toBeLessThanOrEqual(
        capacity(last, resource),
      );
    }
    const priceAt = (level: number) =>
      researchOffer({ ...last, evolutions: { ...last.evolutions, [id]: level - 1 } }, id).cost;
    expect(priceAt(RULES.maxLevel - 2).bricks).toBeLessThan(RULES.maxPrice * MICRO);
    expect(priceAt(RULES.maxLevel - 1).bricks).toBe(RULES.maxPrice * MICRO);
    expect(priceAt(RULES.maxLevel).bricks).toBe(RULES.maxPrice * MICRO);
    expect(priceAt(RULES.maxLevel - 1).sugar).toBeLessThan(RULES.maxPrice * MICRO);
    expect(priceAt(RULES.maxLevel).sugar).toBe(RULES.maxPrice * MICRO);
  });

  it("une évolution exprimée agit, selon son niveau", () => {
    const plain: EvolutionId = "shell";
    const state = player();
    const stat = (id: EvolutionId) => BALANCE.evolutions[id].stat;
    const with2 = (id: EvolutionId): PlayerState => ({
      ...state,
      evolutions: { ...state.evolutions, [id]: 2 },
    });
    expect(evolutionPercent(state, stat(plain))).toBe(0);
    expect(evolutionPercent(with2(plain), stat(plain))).toBe(evolutionBonus(plain, 2));
    expect(evolutionBonus(plain, 2)).toBeGreaterThan(0);
    expect(cellPower(with2(plain))).toBe(cellPower(state) + 2 * BALANCE.power.perEvolutionLevel);
  });

  it("une sauvegarde d'avant les évolutions n'a rien exprimé, et trois organites de moins", () => {
    const state = player();
    const saved = JSON.parse(serializeState(state)) as Record<string, unknown> & {
      organelles: Record<string, number>;
    };
    const old = {
      ...Object.fromEntries(
        Object.entries(saved).filter(([key]) => key !== "evolutions" && key !== "research"),
      ),
      version: 8,
      organelles: Object.fromEntries(
        Object.entries(saved.organelles).filter(
          ([id]) => !["golgi", "nucleus", "lysosome"].includes(id),
        ),
      ),
    };
    const back = deserializeState(JSON.stringify(withSingleSorties(old)));
    expect(back.version).toBe(SAVE_VERSION);
    expect(back.research).toBeNull();
    expect(EVOLUTION_IDS.every((id) => back.evolutions[id] === 0)).toBe(true);
    // Le Noyau, lui, est là dès le départ : une vieille partie le reçoit au niveau 1.
    expect(back.organelles.nucleus).toBe(1);
  });
});

describe("l'arbre se remonte case par case", () => {
  const LINES = [
    ["venom", "frenzy", "plunder", "pursuit", "ferocity"],
    ["shell", "frugal", "reserve", "repair", "rampart"],
    ["enzymes", "synthesis", "foraging", "digestion", "current"],
  ] as const;
  const at = (levels: Partial<Record<EvolutionId, number>>): PlayerState => {
    const base = player(5);
    return { ...base, evolutions: { ...base.evolutions, ...levels } };
  };

  it("chaque case en a une dessous, sauf la première de sa branche", () => {
    for (const line of LINES) {
      line.forEach((id, index) => {
        expect(evolutionBelow(id)).toBe(line[index - 1] ?? null);
      });
    }
  });

  it("une case s'ouvre au niveau 3 de celle d'en dessous, pas avant", () => {
    expect(RULES.openLevel).toBe(3);
    for (const line of LINES) {
      const [first] = line;
      expect(researchOffer(at({}), first).blocked).toBeNull();
      line.slice(1).forEach((id, index) => {
        const below = line[index] ?? first;
        const order: Order = { type: "research", evolution: id };
        const short = at({ [below]: 2 });
        expect(researchOffer(short, id)).toMatchObject({
          blocked: "needsEvolution",
          below: { evolution: below, level: 3 },
        });
        expect(refusal(short, order, short.now)).toBe("needsEvolution");
        const enough = at({ [below]: 3 });
        expect(researchOffer(enough, id)).toMatchObject({ blocked: null, below: null });
        expect(refusal(enough, order, enough.now)).toBeNull();
      });
    }
  });

  it("une case déjà commencée reste ouverte, même si celle d'en dessous est à zéro", () => {
    const state: PlayerState = {
      ...at({ ferocity: 1 }),
      resources: { sugar: 900 * MICRO, bricks: 900 * MICRO, proteins: 400 * MICRO },
    };
    expect(researchOffer(state, "ferocity").blocked).toBeNull();
    expect(refusal(state, { type: "research", evolution: "ferocity" }, state.now)).toBeNull();
  });

  it("une évolution en cours avant la règle s'achève", () => {
    const base = at({});
    const endsAt = base.now + HOUR;
    const state: PlayerState = {
      ...base,
      research: { evolution: "ferocity", toLevel: 1, endsAt },
    };
    expect(advance(state, endsAt).state.evolutions.ferocity).toBe(1);
  });
});

describe("ce qu'une évolution donne, niveau par niveau", () => {
  /** Les mêmes règles, avec un autre pourcentage de croissance du bonus. */
  const growing = (bonusGrowthPercent: number) => ({ ...RULES, bonusGrowthPercent });
  const LEVELS = Array.from({ length: RULES.maxLevel + 1 }, (_, level) => level);

  it("chaque niveau rapporte 12 % de plus que le précédent (propriétaire, 20/12/2026)", () => {
    expect(RULES).toMatchObject({
      bonusGrowthPercent: 112,
      bonusAnchorLevel: 12,
      reductionFloorPercent: -60,
    });
    // Calée au niveau 12 (ADR 0145, quatre calages mesurés) : 12 fois le pourcentage par niveau.
    expect([1, 5, 10, 12, 15, 20].map((level) => evolutionBonus("venom", level))).toEqual([
      2, 13, 35, 48, 74, 143,
    ]);
    expect([1, 5, 10, 12, 15, 20].map((level) => evolutionBonus("ferocity", level))).toEqual([
      2, 16, 44, 60, 93, 179,
    ]);
    expect([1, 5, 10, 12, 15, 20].map((level) => evolutionBonus("frugal", level))).toEqual([
      -1, -9, -26, -36, -56, -60,
    ]);
  });

  it("une réduction au plancher est finie : un niveau de plus ne s'exprime pas", () => {
    const floor = RULES.reductionFloorPercent;
    for (const id of EVOLUTION_IDS.filter((one) => BALANCE.evolutions[one].percentPerLevel < 0)) {
      const atFloor = LEVELS.find((level) => evolutionBonus(id, level) <= floor);
      if (atFloor === undefined || atFloor >= RULES.maxLevel) continue;
      const rich = player(RULES.maxLevel);
      const at = (level: number): PlayerState => ({
        ...rich,
        evolutions: { ...rich.evolutions, [id]: level },
      });
      // Juste avant le plancher, le niveau suivant compte encore ; au plancher, plus rien.
      expect(evolutionBonus(id, atFloor - 1)).toBeGreaterThan(floor);
      expect(researchOffer(at(atFloor - 1), id).blocked).toBeNull();
      expect(researchOffer(at(atFloor), id).blocked).toBe("maxLevel");
      expect(researchOffer(at(atFloor), id).missing).toEqual([]);
      expect(refusal(at(atFloor), { type: "research", evolution: id }, rich.now)).toBe("maxLevel");
    }
    // Sobriété : -60 % dès le niveau 16, les niveaux 17 à 20 ne se paient plus.
    expect(LEVELS.find((level) => evolutionBonus("frugal", level) <= floor)).toBe(16);
  });

  it("au niveau d'ancrage, le bonus vaut exactement l'ancienne valeur linéaire", () => {
    for (const id of EVOLUTION_IDS) {
      const { percentPerLevel } = BALANCE.evolutions[id];
      expect(evolutionBonus(id, RULES.bonusAnchorLevel)).toBe(
        Math.max(RULES.bonusAnchorLevel * percentPerLevel, RULES.reductionFloorPercent),
      );
    }
  });

  it("au niveau 0, rien, jamais un « −0 »", () => {
    for (const id of EVOLUTION_IDS) expect(Object.is(evolutionBonus(id, 0), 0)).toBe(true);
    expect(Object.is(curvedBonus(-3, 0, RULES), 0)).toBe(true);
    // Une petite réduction arrondie à zéro au premier niveau ne donne pas non plus « −0 ».
    expect(Object.is(curvedBonus(-1, 1, RULES), 0)).toBe(true);
  });

  it("un bonus croît strictement d'un niveau au suivant", () => {
    for (const id of EVOLUTION_IDS) {
      if (BALANCE.evolutions[id].percentPerLevel <= 0) continue;
      for (const level of LEVELS.slice(1)) {
        expect(evolutionBonus(id, level)).toBeGreaterThan(evolutionBonus(id, level - 1));
      }
    }
  });

  it("une réduction s'approfondit sans jamais franchir le plancher", () => {
    for (const id of EVOLUTION_IDS) {
      if (BALANCE.evolutions[id].percentPerLevel >= 0) continue;
      for (const level of LEVELS.slice(1)) {
        expect(evolutionBonus(id, level)).toBeLessThanOrEqual(evolutionBonus(id, level - 1));
        expect(evolutionBonus(id, level)).toBeGreaterThanOrEqual(RULES.reductionFloorPercent);
      }
    }
    // Même une réduction démesurée, bien au-delà du plus haut niveau, s'arrête au plancher.
    expect(curvedBonus(-50, 60, RULES)).toBe(RULES.reductionFloorPercent);
    expect(curvedBonus(-3, RULES.maxLevel, { ...RULES, reductionFloorPercent: -10 })).toBe(-10);
  });

  it("contre-épreuve : sans croissance (100 %), on retrouve exactement p × n", () => {
    const flat = { ...growing(100), reductionFloorPercent: -99 };
    for (const id of EVOLUTION_IDS) {
      const { percentPerLevel } = BALANCE.evolutions[id];
      for (const level of LEVELS.slice(1)) {
        expect(curvedBonus(percentPerLevel, level, flat)).toBe(percentPerLevel * level);
      }
    }
  });

  it("le calcul se fait en entiers : même entrée, même résultat, et toujours un entier", () => {
    for (const percent of [-7, -3, 1, 4, 5, 10]) {
      for (const level of LEVELS) {
        const once = curvedBonus(percent, level, growing(137));
        expect(Number.isInteger(once)).toBe(true);
        expect(curvedBonus(percent, level, growing(137))).toBe(once);
      }
    }
    // Une forte croissance sur beaucoup de niveaux ne déborde pas : l'ancrage reste exact.
    expect(curvedBonus(5, 200, { ...growing(300), bonusAnchorLevel: 200 })).toBe(1000);
  });

  it("c'est exactement ce que la cellule reçoit", () => {
    const state = player();
    const grown = { ...state, evolutions: { ...state.evolutions, repair: 2, venom: 1 } };
    expect(evolutionPercent(grown, "buildTime")).toBe(evolutionBonus("repair", 2));
    expect(evolutionPercent(grown, "attack")).toBe(evolutionBonus("venom", 1));
    expect([evolutionBonus("repair", 2), evolutionBonus("venom", 1)]).toEqual([-3, 2]);
  });
});

describe("le calendrier de la saison", () => {
  it("liste les ouvertures à date fixe, dans l'ordre, jusqu'à la fin de la saison", () => {
    const state = player();
    const calendar = seasonCalendar(state);
    expect(calendar.map((entry) => entry.at)).toEqual(
      [...calendar.map((entry) => entry.at)].sort((a, b) => a - b),
    );
    // La terre ferme n'a plus de date à elle (2A) : le palier 12 s'ouvre avec le 11.
    expect(calendar.filter((entry) => entry.kind === "tier").map((entry) => entry.day)).toEqual([
      2, 3, 4, 5, 9, 13, 17, 17,
    ]);
    expect(calendar.filter((entry) => entry.kind === "tier").at(-1)?.index).toBe(12);
    expect(calendar.filter((entry) => entry.kind === "zone").map((entry) => entry.day)).toEqual(
      BALANCE.ocean.zones.slice(1).map((zone) => zone.openDay),
    );
    const end = calendar[calendar.length - 1];
    expect(end).toMatchObject({ kind: "end", day: SEASON_DAYS + 1 });
    for (const entry of calendar) {
      expect(entry.at).toBe(SEASON + (entry.day - 1) * DAY_MS);
      if (entry.kind !== "tier") expect(entry.open).toBe(entry.at <= state.now);
    }
  });

  it("le prochain rendez-vous est toujours celui qui vient ; à l'heure dite, il est ouvert", () => {
    const state = player();
    const next = nextOpening(state);
    expect(next).toMatchObject({ kind: "tier", index: 8, day: 5, open: false });
    if (next === null) throw new Error("ouverture attendue");
    const after = advance(state, next.at).state;
    expect(after.tier).toBe(8);
    expect(
      seasonCalendar(after).find((entry) => entry.index === 8 && entry.kind === "tier")?.open,
    ).toBe(true);
    expect(nextOpening(after)?.at).toBeGreaterThan(next.at);
    const over = advance(state, SEASON + (SEASON_DAYS + 1) * DAY_MS).state;
    expect(nextOpening(over)).toBeNull();
  });
});
