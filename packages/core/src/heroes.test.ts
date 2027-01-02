import { CHEST_RANKS, HEROES, HERO_IDS } from "@o27/data";
import type { HeroId, Order } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it, vi } from "vitest";
import {
  applyOrder,
  createPlayer,
  deserializeState,
  earnHeroChests,
  heroPercent,
  heroPower,
  modifierPercent,
  newHeroes,
  openHeroChests,
  serializeState,
} from "./index";
import type { GameEvent, Heroes, OrderResult, PlayerState } from "./index";
import { addCells, gainHero, giftPercent } from "./heroes";
import { boostsKept } from "./boost";

const T0 = 1_800_000_000_000;

function born(seed = 7): PlayerState {
  return createPlayer(seed, T0, T0, { worldSeed: 27, slot: 4 });
}

function withHeroes(patch: Partial<Heroes>, seed = 7): PlayerState {
  const state = born(seed);
  return { ...state, heroes: { ...state.heroes, ...patch } };
}

function opened(state: PlayerState, count: number): { state: PlayerState; events: GameEvent[] } {
  const step = openHeroChests(state, count);
  if ("error" in step) throw new Error(step.error);
  return { state: step.state, events: [...step.events] };
}

function rarity(hero: HeroId): string {
  return HEROES.heroes[hero].rarity;
}

const OWN = { level: 1, stars: 0, experience: 0 };

/** Un ordre des héros, joué comme en ligne : ils sont ouverts avec leur écran (ADR 0139). */
function play(state: PlayerState, order: Order, at: number): OrderResult {
  return applyOrder(state, order, at);
}

describe("les coffres d'arrivée (ADR 0135)", () => {
  it("ouverts avec leur écran (ADR 0139) : les quatre ordres au palier des héros (ADR 0279)", () => {
    const owned = { "heros-limule": { ...OWN, level: 9 }, "heros-megalodon": OWN };
    const cells = { ...newHeroes().cells, "heros-limule": 10 };
    const young = { ...withHeroes({ owned, cells, amber: 10 ** 6, chests: 1 }), tier: 3 };
    const place = { type: "assignHero", slot: "offense", hero: "heros-limule" } as const;
    const grow: Order[] = [
      { type: "openHeroChest", count: 1 },
      place,
      { type: "starUpHero", hero: "heros-limule" },
      { type: "devourHero", eater: "heros-megalodon", eaten: "heros-limule" },
    ];
    for (const order of grow) {
      expect(applyOrder(young, order, T0 + 1)).toMatchObject({ ok: false, error: "locked" });
      const housed = { ...young, tier: 4, organelles: { ...young.organelles, symbiosome: 1 } };
      expect(applyOrder(housed, order, T0 + 1).ok).toBe(true);
    }
  });

  it("un nouveau joueur a dix coffres, et peut les ouvrir dès sa maison des héros bâtie, par le moteur", () => {
    const fresh = born();
    const state = { ...fresh, tier: 4, organelles: { ...fresh.organelles, symbiosome: 1 } };
    expect(state.heroes.chests).toBe(10);
    expect(state.heroes.arrival).toBe(10);
    const result = play(state, { type: "openHeroChest", count: 10 }, T0 + 1000);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.heroes.chests).toBe(0);
    expect(result.state.heroes.opened).toBe(10);
  });

  it("forcément un héros Commun, jamais mieux, quelle que soit la graine", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 ** 32 - 1 }), (seed) => {
        const { state, events } = opened(born(seed), 10);
        const owned = HERO_IDS.filter((id) => state.heroes.owned[id] !== undefined);
        expect(owned.length).toBeGreaterThanOrEqual(1);
        for (const id of owned) expect(rarity(id)).toBe("common");
        for (const event of events) {
          if (event.type === "heroChestOpened") {
            expect(event.arrival).toBe(true);
            expect(rarity(event.hero)).toBe("common");
          }
        }
        // Le premier héros prend sa place : un Commun garde la cellule, ou la Limule mène l’attaque
        // (ADR 0139).
        expect(state.heroes.defense ?? state.heroes.offense).not.toBeNull();
      }),
      { numRuns: 200, seed: 27 },
    );
  });

  it("le premier coffre donne le héros entier, les suivants des cellules", () => {
    const { events } = opened(born(), 3);
    const chests = events.filter((event) => event.type === "heroChestOpened");
    expect(chests.map((event) => event.cells)).toEqual([0, 3, 3]);
  });
});

describe("le tirage d'un coffre", () => {
  it("même graine, même numéro de coffre : même tirage ; ouvrir d'un coup ou un à un, pareil", () => {
    const state = withHeroes({ arrival: 0, chests: 30 });
    const once = opened(state, 10).state;
    let oneByOne = state;
    for (let i = 0; i < 10; i++) oneByOne = opened(oneByOne, 1).state;
    expect(serializeState(oneByOne)).toBe(serializeState(once));
    expect(serializeState(opened(state, 10).state)).toBe(serializeState(once));
  });

  it("sur 20 000 coffres, les chances suivent la table", () => {
    let heroes = 0;
    let mythicCells = 0;
    let cellChests = 0;
    for (let seed = 0; seed < 2000; seed++) {
      const state = withHeroes({ arrival: 0, chests: 10 }, seed);
      for (const event of opened(state, 10).events) {
        if (event.type !== "heroChestOpened") continue;
        if (event.cells === 0) heroes++;
        else {
          cellChests++;
          if (rarity(event.hero) === "mythic") mythicCells++;
        }
      }
    }
    // Héros entier : 1,312 % en tout ; cellules de Mégalodon : 5 % des coffres à cellules.
    expect(heroes).toBeGreaterThan(180);
    expect(heroes).toBeLessThan(350);
    expect(mythicCells / cellChests).toBeGreaterThan(0.04);
    expect(mythicCells / cellChests).toBeLessThan(0.06);
  });

  it("sans coffre, l'ordre est refusé ; il n'en ouvre jamais plus qu'il n'en reste", () => {
    expect(openHeroChests(withHeroes({ chests: 0, arrival: 0 }), 1)).toEqual({ error: "noChest" });
    expect(opened(withHeroes({ chests: 2, arrival: 0 }), 10).state.heroes.chests).toBe(0);
  });
});

describe("les héros garantis, tous les 25 et tous les 50 coffres (ADR 0139, 0175)", () => {
  const LEGENDARY = HEROES.legendaryGuaranteed;
  const EVERY = HEROES.guaranteedEvery;
  const TOP = new Set(["legendary", "mythic"]);
  type Open = typeof openHeroChests;

  function before(chest: number): number {
    return HEROES.arrivalChests + chest - 1;
  }

  async function withoutGuarantees(): Promise<Open> {
    vi.resetModules();
    vi.doMock("@o27/data", async (importOriginal) => {
      const data = await importOriginal<{ readonly HEROES: typeof HEROES }>();
      const never = Number.MAX_SAFE_INTEGER;
      const legendaryGuaranteed = { ...LEGENDARY, every: never };
      return { ...data, HEROES: { ...data.HEROES, legendaryGuaranteed, guaranteedEvery: never } };
    });
    const module = await import("./hero-chests");
    vi.doUnmock("@o27/data");
    return module.openHeroChests;
  }

  function openMany(open: Open, state: PlayerState, count: number) {
    let current = state;
    const events: GameEvent[] = [];
    for (let left = count; left > 0; left -= HEROES.openAtOnce) {
      const step = open(current, Math.min(left, HEROES.openAtOnce));
      if ("error" in step) throw new Error(step.error);
      current = step.state;
      events.push(...step.events);
    }
    return { state: current, events };
  }

  function chestOf(events: readonly GameEvent[]) {
    const chest = events.find((event) => event.type === "heroChestOpened");
    if (chest?.type !== "heroChestOpened") throw new Error("coffre attendu");
    return chest;
  }

  const promised = (chest: number): "legendary" | "uncommon" | null => {
    if (chest % LEGENDARY.every === 0) return "legendary";
    return chest % EVERY === 0 ? "uncommon" : null;
  };

  it("sur 200 graines : les 25e et 75e valent Peu commun ou mieux, les 50e et 100e Légendaire ou mieux, seuls eux changent", async () => {
    const ordinary = await withoutGuarantees();
    const found = { legendary: new Map<string, number>(), uncommon: new Map<string, number>() };
    const last = LEGENDARY.every * 2;
    for (let seed = 0; seed < 200; seed++) {
      let run = openMany(openHeroChests, withHeroes({ chests: before(last) + 1 }, seed), 10).state;
      expect(run.heroes.arrival).toBe(0);
      for (let chest = 1; chest <= last; chest++) {
        const step = opened(run, 1);
        const mine = chestOf(step.events);
        const usual = chestOf(openMany(ordinary, run, 1).events);
        const floor = promised(chest);
        const good =
          floor === "legendary" ? TOP.has(rarity(usual.hero)) : rarity(usual.hero) !== "common";
        if (floor === null || (usual.cells === 0 && good)) expect(mine).toEqual(usual);
        else {
          expect(mine.cells).toBe(0);
          expect(mine.guaranteed).toBe(floor === "legendary");
          const counts = found[floor];
          counts.set(rarity(mine.hero), (counts.get(rarity(mine.hero)) ?? 0) + 1);
        }
        run = step.state;
      }
    }
    expect([...found.legendary.keys()].sort()).toEqual(["legendary", "mythic"]);
    expect([...found.uncommon.keys()].sort()).toEqual(["epic", "rare", "uncommon"]);
    const share = (counts: Map<string, number>, one: string): number =>
      ((counts.get(one) ?? 0) * 100) / [...counts.values()].reduce((sum, count) => sum + count, 0);
    expect(share(found.legendary, "mythic")).toBeGreaterThan(LEGENDARY.mythicPercent / 2);
    expect(share(found.legendary, "mythic")).toBeLessThan(LEGENDARY.mythicPercent * 1.5);
    for (const one of ["uncommon", "rare"] as const) {
      expect(share(found.uncommon, one)).toBeGreaterThan(
        HEROES.rarities[one].guaranteedPercent * 0.75,
      );
      expect(share(found.uncommon, one)).toBeLessThan(
        HEROES.rarities[one].guaranteedPercent * 1.25,
      );
    }
  });

  it("au 25e, un héros Peu commun ou mieux tiré par chance est gardé, un Commun ne suffit pas", async () => {
    const ordinary = await withoutGuarantees();
    let kept = 0;
    let replaced = 0;
    for (let seed = 0; seed < 4000; seed++) {
      const state = withHeroes({ arrival: 0, chests: 1, opened: before(EVERY) }, seed);
      const usual = chestOf(openMany(ordinary, state, 1).events);
      if (usual.cells > 0) continue;
      const mine = chestOf(opened(state, 1).events);
      if (rarity(usual.hero) === "common") {
        replaced++;
        expect(mine.cells).toBe(0);
        expect(rarity(mine.hero)).not.toBe("common");
      } else {
        kept++;
        expect(mine).toEqual(usual);
      }
    }
    expect(kept).toBeGreaterThan(5);
    expect(replaced).toBeGreaterThan(20);
  });

  it("les coffres d'arrivée ne comptent pas : le 25e ouvert depuis la naissance n'est pas garanti", async () => {
    const ordinary = await withoutGuarantees();
    let cells = 0;
    for (let seed = 0; seed < 40; seed++) {
      const born = withHeroes({ chests: 60 }, seed);
      const sinceBirth = openMany(openHeroChests, born, EVERY - 1).state;
      const mine = chestOf(opened(sinceBirth, 1).events);
      expect(mine).toEqual(chestOf(openMany(ordinary, sinceBirth, 1).events));
      if (mine.cells > 0) cells++;
      const due = openMany(openHeroChests, born, before(EVERY)).state;
      const first = chestOf(opened(due, 1).events);
      expect(first.cells).toBe(0);
      expect(rarity(first.hero)).not.toBe("common");
    }
    expect(cells).toBeGreaterThan(30);
  });

  it("le garanti du 25e ne se dit pas : l'événement ne le marque jamais, celui du 50e si", () => {
    for (let seed = 0; seed < 50; seed++) {
      const marked = [EVERY, LEGENDARY.every, EVERY * 3, LEGENDARY.every * 2].map((chest) => {
        const state = withHeroes({ arrival: 0, chests: 1, opened: before(chest) }, seed);
        return chestOf(opened(state, 1).events).guaranteed;
      });
      expect(marked).toEqual([false, true, false, true]);
    }
  });

  it("un héros déjà possédé donne ses essences", () => {
    const top = HERO_IDS.filter((id) => TOP.has(rarity(id)));
    const owned = Object.fromEntries(top.map((id) => [id, OWN]));
    const due = { arrival: 0, chests: 1, opened: before(LEGENDARY.every) };
    const { state: after, events } = opened(withHeroes({ ...due, owned }), 1);
    const chest = chestOf(events);
    expect(chest.guaranteed).toBe(true);
    expect(after.heroes.owned[chest.hero]).toEqual(OWN);
    expect(after.heroes.cells[chest.hero]).toBe(
      HEROES.rarities[HEROES.heroes[chest.hero].rarity].cells,
    );
  });

  it("même graine, même coffre garanti ; ouvrir d'un coup ou un à un, pareil", () => {
    for (const chest of [EVERY, LEGENDARY.every]) {
      const state = withHeroes({ arrival: 0, chests: 3, opened: before(chest) - 1 }, 42);
      const once = serializeState(opened(state, 3).state);
      let oneByOne = state;
      for (let i = 0; i < 3; i++) oneByOne = opened(oneByOne, 1).state;
      expect(serializeState(oneByOne)).toBe(once);
      expect(serializeState(opened(state, 3).state)).toBe(once);
    }
  });
});

describe("le rang d'un coffre (ADR 0139, décisions du 19/12/2026)", () => {
  function chestsOf(events: readonly GameEvent[]) {
    return events.flatMap((event) => (event.type === "heroChestOpened" ? [event] : []));
  }

  it("sur 300 graines, les rangs suivent leurs parts", () => {
    const seen = new Map<string, number>();
    let total = 0;
    for (let seed = 0; seed < 300; seed++) {
      const state = withHeroes({ arrival: 0, chests: 10, opened: HEROES.arrivalChests }, seed);
      for (const chest of chestsOf(opened(state, 10).events)) {
        seen.set(chest.rank, (seen.get(chest.rank) ?? 0) + 1);
        total++;
      }
    }
    for (const rank of CHEST_RANKS) {
      const share = ((seen.get(rank) ?? 0) * 100) / total;
      const expected = HEROES.chestRanks[rank].percent;
      expect(share).toBeGreaterThan(expected * 0.6);
      expect(share).toBeLessThan(expected * 1.4 + 1);
    }
  });

  it("un coffre d'arrivée est toujours courant", () => {
    for (let seed = 0; seed < 50; seed++) {
      const chests = chestsOf(opened(born(seed), 10).events);
      expect(chests).toHaveLength(10);
      for (const chest of chests) expect(chest.rank).toBe("standard");
    }
  });

  it("les cellules et les accélérateurs selon le rang, héros entier compris ; un seul total", () => {
    for (let seed = 0; seed < 100; seed++) {
      const state = withHeroes({ arrival: 0, chests: 10, opened: HEROES.arrivalChests }, seed);
      const { state: after, events } = opened(state, 10);
      let boosts = 0;
      for (const chest of chestsOf(events)) {
        const rank = HEROES.chestRanks[chest.rank];
        expect(chest.boosts).toBe(rank.boosts);
        expect(chest.cells).toBe(chest.cells === 0 ? 0 : rank.essences);
        boosts += chest.boosts;
      }
      expect(boostsKept(after)).toBe(boostsKept(state) + boosts);
      const gained = events.filter((event) => event.type === "boostGained");
      expect(gained).toEqual([{ type: "boostGained", at: state.now, count: boosts }]);
    }
  });

  it("le coffre de plus des tâches tire sur sa table, plus généreuse ; il s'ouvre après l'arrivée", () => {
    const seen = new Map<string, number>();
    for (let seed = 0; seed < 300; seed++) {
      const state = withHeroes({ arrival: 0, bonus: 1, chests: 2, opened: 20 }, seed);
      const { state: after, events } = opened(state, 2);
      const [bonus, usual] = chestsOf(events);
      if (bonus === undefined || usual === undefined) throw new Error("deux coffres attendus");
      seen.set(bonus.rank, (seen.get(bonus.rank) ?? 0) + 1);
      expect(after.heroes.bonus).toBe(0);
    }
    for (const rank of CHEST_RANKS) {
      const share = ((seen.get(rank) ?? 0) * 100) / 300;
      const expected = HEROES.bonusRankPercent[rank];
      expect(share).toBeGreaterThanOrEqual(expected * 0.6);
      expect(share).toBeLessThanOrEqual(expected * 1.4 + 1);
    }
    // Les coffres d'arrivée d'abord : ils restent courants, le coffre de plus attend.
    const young = withHeroes({ bonus: 1, chests: HEROES.arrivalChests + 1 });
    const first = opened(young, HEROES.arrivalChests);
    expect(chestsOf(first.events).every((chest) => chest.rank === "standard")).toBe(true);
    expect(first.state.heroes).toMatchObject({ arrival: 0, bonus: 1, chests: 1 });
  });

  it("le joueur ne choisit pas le rang de son coffre de plus en choisissant quand il le gagne", () => {
    // Les rangs obtenus, un coffre ouvert à la fois.
    function ranksOpening(
      state: PlayerState,
      count: number,
    ): { state: PlayerState; ranks: string[] } {
      let current = state;
      const ranks: string[] = [];
      for (let i = 0; i < count; i++) {
        const step = opened(current, 1);
        current = step.state;
        ranks.push(...chestsOf(step.events).map((chest) => chest.rank));
      }
      return { state: current, ranks };
    }
    const bonusOf = (state: PlayerState): PlayerState => earnHeroChests(state, 1, T0, 1).state;
    for (let seed = 0; seed < 60; seed++) {
      for (let ordinary = 0; ordinary <= 8; ordinary++) {
        const start = withHeroes(
          { arrival: 0, chests: ordinary, opened: HEROES.arrivalChests },
          seed,
        );
        // La dernière tâche du jour faite avant d'ouvrir les coffres ordinaires…
        const first = ranksOpening(bonusOf(start), ordinary + 1).ranks;
        // … ou après les avoir ouverts un par un : les mêmes rangs, dans un autre ordre.
        const opening = ranksOpening(start, ordinary);
        const after = [...opening.ranks, ...ranksOpening(bonusOf(opening.state), 1).ranks];
        expect([...after].sort()).toEqual([...first].sort());
      }
    }
  });
});

describe("cellules, étoiles, doublons", () => {
  it("dix cellules d'un Commun forment le héros ; les suivantes s'accumulent, sans étoile (ADR 0173)", () => {
    const events: GameEvent[] = [];
    const context = { at: T0, events };
    let heroes = addCells(newHeroes(), "heros-limule", 9, context);
    expect(heroes.owned["heros-limule"]).toBeUndefined();
    heroes = addCells(heroes, "heros-limule", 3, context);
    expect(heroes.owned["heros-limule"]).toEqual(OWN);
    expect(heroes.cells["heros-limule"]).toBe(2);
    heroes = addCells(heroes, "heros-limule", 18, context);
    expect(heroes.owned["heros-limule"]).toEqual(OWN);
    expect(heroes.cells["heros-limule"]).toBe(20);
    expect(events).toEqual([{ type: "heroGained", at: T0, hero: "heros-limule" }]);
  });

  it("un doublon entier vaut les essences d'un héros entier, même à cinq étoiles", () => {
    for (const stars of [0, HEROES.maxStars]) {
      const events: GameEvent[] = [];
      const own = { ...OWN, level: 4, stars };
      const before = { ...newHeroes(), owned: { "heros-megalodon": own } };
      const after = gainHero(before, "heros-megalodon", T0, events);
      const { cells } = HEROES.rarities.mythic;
      expect(after.owned["heros-megalodon"]).toEqual(own);
      expect(after.cells["heros-megalodon"]).toBe(cells);
      expect(after.amber).toBe(0);
      expect(events).toEqual([{ type: "heroDoubled", at: T0, hero: "heros-megalodon", cells }]);
    }
  });

  it("chaque coffre rapporte l'ambre de son rang", () => {
    const { state, events } = opened(withHeroes({ arrival: 0, chests: 200 }), 200);
    let amber = 0;
    for (const event of events) {
      if (event.type !== "heroChestOpened") continue;
      expect(event.amber).toBe(HEROES.chestRanks[event.rank].amber);
      amber += event.amber;
    }
    expect(amber).toBeGreaterThan(0);
    expect(state.heroes.amber).toBe(amber);
  });
});

describe("les places, le bonus connu (ADR 0018)", () => {
  const guard = { ...newHeroes(), owned: { "heros-bothriolepis": OWN, "heros-megalodon": OWN } };

  it("un héros de défense ne mène pas l'attaque ; un héros quitte l'autre place s'il y était", () => {
    const housed = { tier: 4, organelles: { ...born().organelles, symbiosome: 1 } };
    const state = { ...withHeroes(guard), ...housed };
    const order = (slot: "offense" | "defense", hero: HeroId | null) =>
      play(state, { type: "assignHero", slot, hero }, T0 + 1);
    expect(order("offense", "heros-bothriolepis")).toMatchObject({ ok: false, error: "wrongSlot" });
    expect(order("offense", "heros-mosasaure")).toMatchObject({ ok: false, error: "noHero" });
    const placed = order("defense", "heros-bothriolepis");
    expect(placed.ok && placed.state.heroes.defense).toBe("heros-bothriolepis");
    const mixed = {
      ...withHeroes({ owned: { "heros-tiktaalik": OWN }, offense: "heros-tiktaalik" }),
      ...housed,
    };
    const moved = play(
      mixed,
      { type: "assignHero", slot: "defense", hero: "heros-tiktaalik" },
      T0 + 1,
    );
    expect(moved.ok && [moved.state.heroes.offense, moved.state.heroes.defense]).toEqual([
      null,
      "heros-tiktaalik",
    ]);
    const emptied = play(mixed, { type: "assignHero", slot: "offense", hero: null }, T0 + 1);
    expect(emptied.ok && emptied.state.heroes.offense).toBeNull();
  });

  it("le héros en place ajoute sa force, connue d'avance, à la défense ou à l'attaque", () => {
    const without = withHeroes(guard);
    const guarded = withHeroes({
      ...guard,
      defense: "heros-bothriolepis",
      offense: "heros-megalodon",
    });
    const guardPower = heroPower("heros-bothriolepis", OWN);
    expect(modifierPercent(guarded, "defense") - modifierPercent(without, "defense")).toBe(
      Math.trunc(guardPower / 10),
    );
    expect(modifierPercent(guarded, "attack") - modifierPercent(without, "attack")).toBe(
      Math.trunc(heroPower("heros-megalodon", OWN) / 10) +
        giftPercent("heros-megalodon", 0, "attack"),
    );
    // Le bonus propre du Bothriolepis : moins d’entretien.
    expect(heroPercent(guarded, "upkeep")).toBe(
      HEROES.heroes["heros-bothriolepis"].unique?.percent,
    );
    // Le même pour toutes les graines : aucun tirage dans le bonus (règle B-25).
    for (const seed of [1, 2, 3]) {
      const other = { ...guarded, seed, rngState: seed };
      expect(modifierPercent(other, "attack")).toBe(modifierPercent(guarded, "attack"));
    }
  });

  it("un héros de mouvement raccourcit les trajets, à l'une ou l'autre place", () => {
    const own = { "heros-ichtyosaure": OWN };
    const state = withHeroes({ owned: own, offense: "heros-ichtyosaure" });
    const expected = -Math.trunc(
      (heroPower("heros-ichtyosaure", OWN) * HEROES.movementPercent) / 1000,
    );
    expect(heroPercent(state, "travelTime")).toBe(expected);
    expect(heroPercent(state, "attack")).toBe(0);
    const behind = withHeroes({ owned: own, defense: "heros-ichtyosaure" });
    expect(heroPercent(behind, "travelTime")).toBe(expected);
  });
});

describe("les héros dans la sauvegarde (version 27)", () => {
  it("sérialiser puis relire redonne exactement les héros", () => {
    const owned = {
      "heros-limule": OWN,
      "heros-coelacanthe": { level: 3, stars: 1, experience: 12 },
    };
    const state = withHeroes({
      owned,
      defense: "heros-limule",
      offense: "heros-coelacanthe",
      amber: 40,
    });
    const again = deserializeState(serializeState(state));
    expect(again.heroes).toEqual(state.heroes);
    expect(serializeState(again)).toBe(serializeState(state));
  });

  it("une forme abîmée est refusée : héros inconnu, place d'un héros absent, niveau 0", () => {
    const state = withHeroes({ owned: { "heros-limule": OWN } });
    const written = JSON.parse(serializeState(state)) as Record<string, unknown>;
    const broken = (heroes: object) => () =>
      deserializeState(JSON.stringify({ ...written, heroes: { ...state.heroes, ...heroes } }));
    expect(broken({ owned: { "heros-dragon": OWN } })).toThrow(TypeError);
    expect(broken({ offense: "heros-megalodon" })).toThrow(TypeError);
    expect(broken({ owned: { "heros-limule": { ...OWN, level: 0 } } })).toThrow(TypeError);
    expect(broken({ owned: { "heros-limule": { ...OWN, experience: -1 } } })).toThrow(TypeError);
    expect(broken({ amber: -1 })).toThrow(TypeError);
    expect(broken({ offense: "heros-limule", defense: "heros-limule" })).toThrow(TypeError);
  });
});
