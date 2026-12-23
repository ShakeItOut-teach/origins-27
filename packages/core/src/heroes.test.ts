import { CHEST_RANKS, HEROES, HERO_IDS } from "@o27/data";
import type { HeroId, Order } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it, vi } from "vitest";
import {
  afterDevour,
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
import { devourRefusal } from "./hero-devour";
import { levelUpRefusal } from "./hero-growth";
import { addCells, gainHero } from "./heroes";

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

const OWN = { level: 1, stars: 0, absorbed: 0 };

/** Un ordre des héros, joué comme en ligne : ils sont ouverts avec leur écran (ADR 0139). */
function play(state: PlayerState, order: Order, at: number): OrderResult {
  return applyOrder(state, order, at);
}

describe("les coffres d'arrivée (ADR 0135)", () => {
  it("ouverts avec leur écran (ADR 0139) : ouvrir et placer dès le palier 0, monter et dévorer au palier 4", () => {
    const owned = { "heros-limule": OWN, "heros-ammonite": OWN };
    const young = { ...withHeroes({ owned, amber: 10 ** 6, chests: 1 }), tier: 0 };
    expect(applyOrder(young, { type: "openHeroChest", count: 1 }, T0 + 1).ok).toBe(true);
    const place = { type: "assignHero", slot: "offense", hero: "heros-limule" } as const;
    expect(applyOrder(young, place, T0 + 1).ok).toBe(true);
    const grow: Order[] = [
      { type: "levelUpHero", hero: "heros-limule" },
      { type: "devourHero", eater: "heros-limule", eaten: "heros-ammonite" },
    ];
    for (const order of grow) {
      expect(applyOrder(young, order, T0 + 1)).toMatchObject({ ok: false, error: "locked" });
      expect(applyOrder({ ...young, tier: 4 }, order, T0 + 1).ok).toBe(true);
    }
  });

  it("un nouveau joueur a dix coffres, et peut les ouvrir dès le palier 0, par le moteur", () => {
    const state = born();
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

  it("au centième coffre sans héros Peu commun ou mieux, ce héros est garanti", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 ** 32 - 1 }), (seed) => {
        const state = withHeroes({ arrival: 0, chests: 1, sinceGuaranteed: 99 }, seed);
        const { state: after, events } = opened(state, 1);
        const chest = events.find((event) => event.type === "heroChestOpened");
        expect(chest?.cells).toBe(0);
        if (chest?.type === "heroChestOpened") expect(rarity(chest.hero)).not.toBe("common");
        expect(after.heroes.sinceGuaranteed).toBe(0);
      }),
      { numRuns: 200, seed: 27 },
    );
  });

  it("le compteur garanti avance à chaque coffre sans héros Peu commun ou mieux", () => {
    const state = withHeroes({ arrival: 0, chests: 5 });
    const after = opened(state, 5).state;
    expect(after.heroes.sinceGuaranteed).toBe(5);
  });

  it("sur 20 000 coffres, les chances suivent la table", () => {
    let heroes = 0;
    let mythicCells = 0;
    let cellChests = 0;
    for (let seed = 0; seed < 2000; seed++) {
      const state = withHeroes({ arrival: 0, chests: 10, sinceGuaranteed: 0 }, seed);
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

describe("le Légendaire garanti (réponse du propriétaire du 19/12/2026)", () => {
  const LEGENDARY = HEROES.legendaryGuaranteed;
  const TOP = new Set(["legendary", "mythic"]);
  type Open = typeof openHeroChests;

  /** `opened` juste avant le coffre ordinaire numéro `chest` : les coffres d'arrivée d'abord. */
  function before(chest: number): number {
    return HEROES.arrivalChests + chest - 1;
  }

  /** Le même moteur sans le Légendaire garanti : la partie identique de référence. */
  async function withoutLegendary(): Promise<Open> {
    vi.resetModules();
    vi.doMock("@o27/data", async (importOriginal) => {
      const data = await importOriginal<{ readonly HEROES: typeof HEROES }>();
      const never = { ...LEGENDARY, every: Number.MAX_SAFE_INTEGER };
      return { ...data, HEROES: { ...data.HEROES, legendaryGuaranteed: never } };
    });
    const module = await import("./hero-chests");
    vi.doUnmock("@o27/data");
    return module.openHeroChests;
  }

  /** Ouvre `count` coffres, par lots comme l'écran ; le tirage de chacun suit. */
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

  it("sur 200 graines : les coffres 50, 100 et 150 donnent un Légendaire ou un Mythique, seuls eux changent", async () => {
    const ordinary = await withoutLegendary();
    let mythic = 0;
    let guaranteed = 0;
    const last = LEGENDARY.every * 3;
    for (let seed = 0; seed < 200; seed++) {
      let run = openMany(openHeroChests, withHeroes({ chests: before(last) + 1 }, seed), 10).state;
      expect(run.heroes.arrival).toBe(0);
      for (let chest = 1; chest <= last; chest++) {
        // Le même coffre, ouvert depuis le même état avec et sans le Légendaire garanti.
        const step = opened(run, 1);
        const mine = chestOf(step.events);
        const usual = chestOf(openMany(ordinary, run, 1).events);
        if (chest % LEGENDARY.every !== 0) {
          expect(mine).toEqual(usual);
        } else {
          // Un héros entier Légendaire ou Mythique, garanti sauf si le tirage le donnait déjà.
          const alreadyTop = usual.cells === 0 && TOP.has(rarity(usual.hero));
          expect(mine.cells).toBe(0);
          expect(TOP.has(rarity(mine.hero))).toBe(true);
          expect(mine.guaranteed).toBe(!alreadyTop);
          if (alreadyTop) expect(mine).toEqual(usual);
          else {
            guaranteed++;
            if (rarity(mine.hero) === "mythic") mythic++;
            // Il ne remet pas le compteur du garanti Peu commun à zéro.
            expect(step.state.heroes.sinceGuaranteed).toBe(run.heroes.sinceGuaranteed + 1);
          }
        }
        run = step.state;
      }
    }
    // 20 % de Mythique : une borne large, jamais zéro.
    expect(mythic).toBeGreaterThan(guaranteed * 0.1);
    expect(mythic).toBeLessThan(guaranteed * 0.3);
  });

  it("sur le même coffre que le garanti Peu commun, le Légendaire passe ; le Peu commun vient au suivant", () => {
    for (let seed = 0; seed < 50; seed++) {
      const due = { arrival: 0, chests: 2, opened: before(LEGENDARY.every) };
      const state = withHeroes({ ...due, sinceGuaranteed: HEROES.guaranteedEvery - 1 }, seed);
      const { state: after, events } = opened(state, 2);
      const [legendary, next] = events.filter((event) => event.type === "heroChestOpened");
      if (legendary === undefined || next === undefined) throw new Error("deux coffres attendus");
      expect(TOP.has(rarity(legendary.hero))).toBe(true);
      expect(legendary.guaranteed).toBe(true);
      expect(next.cells).toBe(0);
      expect(rarity(next.hero)).not.toBe("common");
      expect(after.heroes.sinceGuaranteed).toBe(0);
    }
  });

  it("un héros déjà possédé prend une étoile ; un Légendaire tiré par chance remet le compteur", () => {
    const top = HERO_IDS.filter((id) => TOP.has(rarity(id)));
    const owned = Object.fromEntries(top.map((id) => [id, OWN]));
    const due = { arrival: 0, chests: 1, opened: before(LEGENDARY.every) };
    const state = withHeroes({ ...due, sinceGuaranteed: 3, owned });
    const { state: after, events } = opened(state, 1);
    const chest = chestOf(events);
    expect(chest.guaranteed).toBe(true);
    expect(after.heroes.owned[chest.hero]?.stars).toBe(1);
    expect(after.heroes.sinceGuaranteed).toBe(4);
  });

  it("même graine, même coffre garanti", () => {
    const state = withHeroes({ arrival: 0, chests: 3, opened: before(LEGENDARY.every) - 1 }, 42);
    expect(serializeState(opened(state, 3).state)).toBe(serializeState(opened(state, 3).state));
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
      expect(after.boosts).toBe(state.boosts + boosts);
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
  it("dix cellules d'un Commun forment le héros ; les suivantes lui donnent une étoile", () => {
    const events: GameEvent[] = [];
    const context = { at: T0, events };
    let heroes = addCells(newHeroes(), "heros-limule", 9, context);
    expect(heroes.owned["heros-limule"]).toBeUndefined();
    heroes = addCells(heroes, "heros-limule", 3, context);
    expect(heroes.owned["heros-limule"]).toEqual(OWN);
    expect(heroes.cells["heros-limule"]).toBe(2);
    heroes = addCells(heroes, "heros-limule", 18, context);
    expect(heroes.owned["heros-limule"]?.stars).toBe(2);
    expect(heroes.cells["heros-limule"]).toBe(0);
  });

  it("à cinq étoiles, un doublon devient de l'ambre", () => {
    const events: GameEvent[] = [];
    const full = { ...newHeroes(), owned: { "heros-megalodon": { ...OWN, stars: 5 } } };
    const after = gainHero(full, "heros-megalodon", T0, events);
    expect(after.owned["heros-megalodon"]?.stars).toBe(5);
    expect(after.amber).toBe(HEROES.rarities.mythic.duplicateAmber);
  });
});

describe("les places, le bonus connu (ADR 0018)", () => {
  const guard = { ...newHeroes(), owned: { "heros-bothriolepis": OWN, "heros-megalodon": OWN } };

  it("un héros de défense ne mène pas l'attaque ; un héros quitte l'autre place s'il y était", () => {
    const state = withHeroes(guard);
    const order = (slot: "offense" | "defense", hero: HeroId | null) =>
      play(state, { type: "assignHero", slot, hero }, T0 + 1);
    expect(order("offense", "heros-bothriolepis")).toMatchObject({ ok: false, error: "wrongSlot" });
    expect(order("offense", "heros-mosasaure")).toMatchObject({ ok: false, error: "noHero" });
    const placed = order("defense", "heros-bothriolepis");
    expect(placed.ok && placed.state.heroes.defense).toBe("heros-bothriolepis");
    const mixed = withHeroes({ owned: { "heros-tiktaalik": OWN }, offense: "heros-tiktaalik" });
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
      Math.trunc(heroPower("heros-megalodon", OWN) / 10),
    );
    // Le bonus propre du Bothriolepis : moins d’entretien.
    expect(heroPercent(guarded, "upkeep")).toBe(HEROES.heroes["heros-bothriolepis"].unique.percent);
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

describe("monter un héros, en dévorer un", () => {
  function tier4(patch: Partial<Heroes>): PlayerState {
    return { ...withHeroes(patch), tier: 4 };
  }

  it("monter coûte de l'ambre, de plus en plus ; refusé avant les troupes, sans ambre, au plus haut", () => {
    const owned = { "heros-limule": OWN };
    const order = { type: "levelUpHero", hero: "heros-limule" } as const;
    expect(play(withHeroes({ owned, amber: 99 }), order, T0 + 1)).toMatchObject({
      ok: false,
      error: "locked",
    });
    const cost = HEROES.rarities.common.amberPerLevel;
    const leveled = play(tier4({ owned, amber: cost }), order, T0 + 1);
    expect(leveled.ok && leveled.state.heroes).toMatchObject({
      amber: 0,
      owned: { "heros-limule": { level: 2 } },
    });
    expect(play(tier4({ owned, amber: cost - 1 }), order, T0 + 1)).toMatchObject({
      error: "insufficient",
    });
    const top = { "heros-limule": { ...OWN, level: HEROES.maxLevel } };
    expect(play(tier4({ owned: top, amber: 10 ** 6 }), order, T0 + 1)).toMatchObject({
      error: "maxLevel",
    });
    expect(play(tier4({ amber: 99 }), order, T0 + 1)).toMatchObject({ error: "noHero" });
    // La fiche lit le même refus que l'ordre (F-01).
    const refused = (heroes: Partial<Heroes>) =>
      levelUpRefusal(tier4(heroes).heroes, "heros-limule");
    expect(refused({ owned, amber: cost })).toBeNull();
    expect(refused({ owned, amber: cost - 1 })).toBe("insufficient");
    expect(refused({ owned: top, amber: 10 ** 6 })).toBe("maxLevel");
    expect(refused({ amber: 99 })).toBe("noHero");
  });

  it("le dévoreur garde le quart de la force du dévoré ; le dévoré disparaît, et sa place se vide", () => {
    const owned = { "heros-limule": OWN, "heros-megalodon": { level: 5, stars: 2, absorbed: 0 } };
    const cells = { ...newHeroes().cells, "heros-megalodon": 120 };
    const state = tier4({ owned, cells, offense: "heros-megalodon", defense: "heros-limule" });
    const eaten = heroPower("heros-megalodon", { level: 5, stars: 2, absorbed: 0 });
    const result = play(
      state,
      { type: "devourHero", eater: "heros-limule", eaten: "heros-megalodon" },
      T0 + 1,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.heroes.owned["heros-megalodon"]).toBeUndefined();
    expect(result.state.heroes.owned["heros-limule"]?.absorbed).toBe(Math.trunc(eaten / 4));
    // L'aperçu de l'écran lit la même formule que l'ordre (F-01).
    expect(result.state.heroes.owned["heros-limule"]).toEqual(
      afterDevour(OWN, "heros-megalodon", { level: 5, stars: 2, absorbed: 0 }),
    );
    expect(result.state.heroes.offense).toBeNull();
    expect(result.state.heroes.defense).toBe("heros-limule");
    // Ses cellules réunies vers une prochaine copie restent : elles pourront le reformer (à valider).
    expect(result.state.heroes.cells["heros-megalodon"]).toBe(120);
    const self = { type: "devourHero", eater: "heros-limule", eaten: "heros-limule" } as const;
    expect(play(state, self, T0 + 1)).toMatchObject({ error: "sameHero" });
    const ghost = { type: "devourHero", eater: "heros-limule", eaten: "heros-mosasaure" } as const;
    expect(play(state, ghost, T0 + 1)).toMatchObject({ error: "noHero" });
    expect(devourRefusal(state.heroes, "heros-limule", "heros-limule")).toBe("sameHero");
    expect(devourRefusal(state.heroes, "heros-limule", "heros-mosasaure")).toBe("noHero");
    expect(devourRefusal(state.heroes, "heros-limule", "heros-megalodon")).toBeNull();
  });
});

describe("les héros dans la sauvegarde (version 27)", () => {
  it("sérialiser puis relire redonne exactement les héros", () => {
    const owned = {
      "heros-limule": OWN,
      "heros-coelacanthe": { level: 3, stars: 1, absorbed: 12 },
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
    expect(broken({ amber: -1 })).toThrow(TypeError);
    expect(broken({ offense: "heros-limule", defense: "heros-limule" })).toThrow(TypeError);
  });
});
