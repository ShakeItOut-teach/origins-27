import {
  BALANCE,
  BIRTH_ORGANELLES,
  MAX_RELEASED_TIER,
  MUTATION_IDS,
  ORGANELLE_IDS,
  RESOURCE_IDS,
} from "@o27/data";
import type { Order, OrganelleId } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  SAVE_VERSION,
  advance,
  applyOrder,
  geneRowOffer,
  capacity,
  createPlayer,
  DAY_MS,
  describeCreature,
  deserializeState,
  levelCost,
  levelDuration,
  MICRO,
  productionRate,
  seasonDay,
  serializeState,
  summarizeAbsence,
  tapYield,
} from "./index";
import type { OrderErrorCode, PlayerState } from "./index";

const T0 = 1_800_000_000_000;

function fresh(seed = 7): PlayerState {
  return createPlayer(seed, T0, T0);
}

/** Donne des ressources sans passer par le jeu, pour aller droit au cas testé. */
function give(state: PlayerState, sugar: number, bricks = 0): PlayerState {
  return { ...state, resources: { sugar: sugar * MICRO, bricks: bricks * MICRO, proteins: 0 } };
}

function ok(state: PlayerState, order: Order, now: number): PlayerState {
  const result = applyOrder(state, order, now);
  if (!result.ok) throw new Error(`ordre refusé : ${result.error}`);
  return result.state;
}

function refusal(state: PlayerState, order: Order, now: number): OrderErrorCode | null {
  const result = applyOrder(state, order, now);
  return result.ok ? null : result.error;
}

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

/**
 * Deux données identiques : mêmes nombres, mêmes textes, tableaux et objets simples aux mêmes
 * clés. Plus exigeante que `toEqual` : quand elle dit oui, `toEqual` dit oui aussi. Tout ce
 * qui n'est ni tableau ni objet simple (une date, un ensemble…) est renvoyé à `toEqual`.
 */
function sameData(one: unknown, other: unknown): boolean {
  if (Object.is(one, other)) return true;
  if (typeof one !== "object" || typeof other !== "object" || one === null || other === null) {
    return false;
  }
  const kind = Object.getPrototypeOf(one) as unknown;
  if (kind !== Object.getPrototypeOf(other)) return false;
  if (kind !== Object.prototype && kind !== Array.prototype) return false;
  const keys = Object.keys(one);
  if (keys.length !== Object.keys(other).length) return false;
  const left = one as Record<string, unknown>;
  const right = other as Record<string, unknown>;
  return keys.every((key) => Object.hasOwn(right, key) && sameData(left[key], right[key]));
}

const FIRST_TWO = ["mitochondrion", "ribosome"] as const;

function builtFirst(start: PlayerState, organelles: readonly OrganelleId[]): PlayerState {
  return organelles.reduce((state, organelle) => {
    const going = ok(give(state, 1000, 1000), { type: "build", organelle }, state.now);
    return advance(going, state.now + levelDuration(state, organelle, 1)).state;
  }, start);
}

function atTier1(seed = 7): PlayerState {
  const harvested = ok(fresh(seed), { type: "harvest", taps: 10 }, T0);
  return give(builtFirst(harvested, FIRST_TWO), 0);
}

/** Deux gènes de la première ligne de la grille (ADR 0112). */
const FIRST_GENES: Order = { type: "chooseGenes", genes: ["swiftCilia", "thickWall"] };

function atTier4(seed = 7): PlayerState {
  const first = atTier1(seed);
  const grown = {
    ...first,
    organelles: { ...first.organelles, nucleus: 2, nursery: 1 },
    troops: { ...first.troops, hunter: 10 },
    counters: { ...first.counters, organellesBuilt: 4, mapHarvests: 1 },
  };
  return advance(grown, grown.now).state;
}

describe("palier 0 : une cellule, un geste", () => {
  it("un nouveau joueur n'a rien d'autre qu'une cellule vide et son Noyau", () => {
    const state = fresh();
    expect(state.tier).toBe(0);
    expect(state.resources).toEqual({ sugar: 0, bricks: 0, proteins: 0 });
    expect(ORGANELLE_IDS.filter((id) => state.organelles[id] > 0)).toEqual(BIRTH_ORGANELLES);
    expect(BIRTH_ORGANELLES.every((id) => state.organelles[id] === 1)).toBe(true);
  });

  it("on récolte et on bâtit les deux premiers bâtiments, rien d'autre (ADR 0279)", () => {
    const state = give(fresh(), 1000, 1000);
    for (const organelle of FIRST_TWO) {
      expect(refusal(state, { type: "build", organelle }, T0)).toBeNull();
    }
    expect(refusal(state, { type: "build", organelle: "nursery" }, T0)).toBe("locked");
    expect(refusal(state, { type: "upgrade", organelle: "nucleus" }, T0)).toBe("locked");
    expect(refusal(state, FIRST_GENES, T0)).toBe("locked");
    expect(refusal(fresh(), { type: "harvest", taps: 1 }, T0)).toBeNull();
  });

  it("le premier toucher rapporte du sucre, le deuxième bâtiment fini ouvre le palier 1", () => {
    const result = applyOrder(fresh(), { type: "harvest", taps: 1 }, T0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.resources.sugar).toBe(BALANCE.tap.yieldMilli * 1000);
    expect(result.state.tier).toBe(0);
    expect(result.events.map((e) => e.type)).toEqual(["harvested"]);

    const one = builtFirst(result.state, ["mitochondrion"]);
    expect(one.tier).toBe(0);
    const second = ok(give(one, 1000), { type: "build", organelle: "ribosome" }, one.now);
    const done = advance(second, second.construction?.endsAt ?? 0);
    expect(done.state.tier).toBe(1);
    expect(done.events.map((e) => e.type)).toEqual(["constructionDone", "tierReached"]);
  });
});

describe("récolte", () => {
  it("limite le nombre de touchers comptés d'un coup", () => {
    const state = ok(fresh(), { type: "harvest", taps: 100 }, T0);
    expect(state.counters.harvests).toBe(BALANCE.tap.burst);
    expect(refusal(state, { type: "harvest", taps: 1 }, T0)).toBe("tooFast");
  });

  it("le budget de touchers revient avec le temps", () => {
    const spent = ok(fresh(), { type: "harvest", taps: 100 }, T0);
    const later = ok(spent, { type: "harvest", taps: 100 }, T0 + 1000);
    expect(later.counters.harvests - spent.counters.harvests).toBe(
      1000 / BALANCE.tap.minIntervalMs,
    );
  });

  it("ne dépasse jamais le stockage, et refuse quand il est plein", () => {
    const full = give(fresh(), BALANCE.baseStorage.sugar - 1);
    const state = ok(full, { type: "harvest", taps: 10 }, T0);
    expect(state.resources.sugar).toBe(capacity(state, "sugar"));
    expect(refusal(state, { type: "harvest", taps: 1 }, T0 + 5000)).toBe("storageFull");
  });
});

describe("paliers 0 et 1 : construire", () => {
  it("au palier 1, accepte l'amélioration du Noyau, refuse les organites du palier 2", () => {
    const state = give(atTier1(), 1000, 1000);
    const { now } = state;
    expect(refusal(state, { type: "upgrade", organelle: "nucleus" }, now)).toBeNull();
    expect(refusal(state, { type: "build", organelle: "nursery" }, now)).toBe("locked");
    expect(refusal(state, FIRST_GENES, now)).toBe("locked");
  });

  it("la construction coûte, dure, puis produit", () => {
    const start = give(fresh(), 1);
    const building = ok(start, { type: "build", organelle: "mitochondrion" }, T0);
    expect(building.resources.sugar).toBe(0);
    const built = T0 + (BALANCE.organelles.mitochondrion.firstBuild?.seconds ?? 0) * 1000;
    expect(building.construction?.endsAt).toBe(built);
    expect(productionRate(building, "sugar")).toBe(0);

    const done = advance(building, built);
    expect(done.state.organelles.mitochondrion).toBe(1);
    expect(done.state.construction).toBeNull();
    expect(done.events.map((e) => e.type)).toEqual(["constructionDone"]);

    const later = advance(done.state, built + 10_000).state;
    expect(later.resources.sugar).toBe(5 * MICRO);
  });

  it("refuse : pas assez, déjà construit ; un deuxième bâtiment attend derrière le premier", () => {
    const poor = { ...fresh(), tier: 1 };
    expect(refusal(poor, { type: "build", organelle: "ribosome" }, T0)).toBe("insufficient");
    const building = ok(give(poor, 1000), { type: "build", organelle: "mitochondrion" }, T0);
    const queued = ok(building, { type: "build", organelle: "ribosome" }, T0);
    expect(queued.construction).toEqual(building.construction);
    expect(queued.buildQueue).toMatchObject([{ organelle: "ribosome", toLevel: 1 }]);
    const built = advance(building, building.construction?.endsAt ?? 0).state;
    expect(refusal(built, { type: "build", organelle: "mitochondrion" }, built.now)).toBe(
      "alreadyBuilt",
    );
  });

  it("la réserve agrandit le stockage ; rien n'augmente le toucher, qui vaut un dixième", () => {
    // Passé la réserve de départ (ADR 0141), il ne reste que la réserve ordinaire.
    const young = atTier4();
    const built = { ...young, organelles: { ...young.organelles, nucleus: 1, vacuole: 1 } };
    const state = { ...built, now: built.seasonStart + BALANCE.startReserve.lastDay * DAY_MS };
    const vacuole = BALANCE.organelles.vacuole.effect;
    if (vacuole.kind !== "storage") throw new Error("la Vacuole agrandit la réserve");
    expect(capacity(state, "sugar")).toBe(
      (BALANCE.baseStorage.sugar + vacuole.addPerLevel) * MICRO,
    );
    expect(tapYield()).toBe(MICRO / 10);
    expect(BALANCE.organelles.cilia.effect.kind).toBe("bonus");
  });
});

describe("paliers 2 à 4 : muter", () => {
  it("la première récolte sur la carte ouvre le palier 4 et la première ligne des gènes, sans tirage", () => {
    const state = atTier4();
    expect(state.tier).toBe(4);
    expect(state.counters.organellesBuilt).toBe(4);
    expect(state.mutationOffer).toBeNull();
    expect(geneRowOffer(state)).toMatchObject({ row: 1, take: 2, blocked: null });
  });

  it("le choix des gènes change la créature, une seule fois ; un seul suffit, le second reste à prendre (ADR 0279)", () => {
    const state = give(atTier4(), 50);
    const now = state.now;
    expect(refusal(state, { type: "chooseGenes", genes: ["thrift", "thickWall"] }, now)).toBe(
      "notInOffer",
    );
    const mutated = ok(state, FIRST_GENES, now);
    expect(mutated.mutations).toEqual(["swiftCilia", "thickWall"]);
    expect(describeCreature(mutated).traits).toEqual([
      BALANCE.mutations.swiftCilia.trait,
      BALANCE.mutations.thickWall.trait,
    ]);
    expect(refusal(mutated, FIRST_GENES, now)).toBe("locked");
    const single = ok(state, { type: "chooseGenes", genes: ["thickWall"] }, now);
    expect(single.mutations).toEqual(["thickWall"]);
  });

  it("ne dépasse pas le dernier palier livré", () => {
    const state = give(atTier4(), 50);
    const mutated = ok(state, FIRST_GENES, state.now);
    expect(mutated.counters.mutationsChosen).toBe(2);
    expect(mutated.tier).toBe(4);
    expect(advance(mutated, mutated.now + 60 * DAY_MS).state.tier).toBeLessThanOrEqual(
      MAX_RELEASED_TIER,
    );
  });

  it("ouvre la réserve et l'amélioration", () => {
    const state = give(atTier4(), 1000, 1000);
    const now = state.now;
    expect(refusal(state, { type: "build", organelle: "vacuole" }, now)).toBeNull();
    expect(refusal(state, { type: "upgrade", organelle: "vacuole" }, now)).toBe("notBuilt");
    const upgrading = ok(state, { type: "upgrade", organelle: "mitochondrion" }, now);
    const cost = levelCost(state, "mitochondrion", 2);
    expect(cost.bricks).toBeGreaterThan(0);
    expect(upgrading.resources.bricks).toBe(state.resources.bricks - cost.bricks);
    const done = advance(upgrading, now + levelDuration(state, "mitochondrion", 2)).state;
    expect(done.organelles.mitochondrion).toBe(2);
    expect(done.counters.organellesBuilt).toBe(4);
  });

  // Au plus haut rang de la mer, le refus dit le chemin : sortir des eaux (ADR 0115, décision 6).
  it("refuse d'améliorer au-delà du niveau maximal", () => {
    const base = atTier4();
    const maxed: PlayerState = {
      ...give(base, 100_000, 100_000),
      organelles: { ...base.organelles, mitochondrion: BALANCE.higherRanks.maxLevel },
    };
    expect(refusal(maxed, { type: "upgrade", organelle: "mitochondrion" }, maxed.now)).toBe(
      "needsLand",
    );
  });

  it("une même graine donne la même créature, deux graines des créatures différentes", () => {
    expect(describeCreature(atTier4(11))).toEqual(describeCreature(atTier4(11)));
    const hues = new Set([1, 2, 3, 4, 5, 6].map((seed) => describeCreature(fresh(seed)).hue));
    expect(hues.size).toBeGreaterThan(1);
  });
});

describe("temps", () => {
  it("refuse une heure antérieure à l'état", () => {
    expect(refusal(fresh(), { type: "harvest", taps: 1 }, T0 - 1)).toBe("timeBackwards");
    expect(() => advance(fresh(), T0 - 1)).toThrow(RangeError);
  });

  it("compte les jours de saison à partir de 1", () => {
    const state = fresh();
    expect(seasonDay(state, T0)).toBe(1);
    expect(seasonDay(state, T0 + DAY_MS - 1)).toBe(1);
    expect(seasonDay(state, T0 + DAY_MS)).toBe(2);
  });

  it("résume une absence", () => {
    const before = ok(give(fresh(), 1), { type: "build", organelle: "mitochondrion" }, T0);
    const step = advance(before, T0 + 8 * 3_600_000);
    const summary = summarizeAbsence(step.state, before);
    expect(summary.elapsedMs).toBe(8 * 3_600_000);
    expect(summary.constructionsDone).toEqual([{ organelle: "mitochondrion", level: 1 }]);
    expect(summary.gained.sugar).toBe(capacity(step.state, "sugar"));
  });
});

describe("garanties du moteur", () => {
  it("ne modifie jamais l'état reçu", () => {
    const state = deepFreeze(give(atTier4(), 1000, 1000));
    const copy = serializeState(state);
    applyOrder(state, { type: "harvest", taps: 5 }, state.now + 1000);
    applyOrder(state, { type: "build", organelle: "vacuole" }, state.now + 1000);
    advance(state, state.now + 100_000);
    expect(serializeState(state)).toBe(copy);
  });

  it("un ordre refusé ne change rien", () => {
    const state = fresh();
    const result = applyOrder(state, { type: "build", organelle: "mitochondrion" }, T0);
    expect(result).toEqual({ ok: false, error: "insufficient" });
  });

  const orderArb: fc.Arbitrary<Order> = fc.oneof(
    fc.record({ type: fc.constant("harvest" as const), taps: fc.integer({ min: 1, max: 100 }) }),
    fc.record({
      type: fc.constant("build" as const),
      organelle: fc.constantFrom(...ORGANELLE_IDS),
    }),
    fc.record({
      type: fc.constant("upgrade" as const),
      organelle: fc.constantFrom(...ORGANELLE_IDS),
    }),
    fc.record({
      type: fc.constant("chooseMutation" as const),
      mutation: fc.constantFrom(...MUTATION_IDS),
    }),
  );
  const stepArb = fc.record({ wait: fc.integer({ min: 0, max: 120_000 }), order: orderArb });
  const gameArb = fc.record({
    seed: fc.integer({ min: 0, max: 2 ** 32 - 1 }),
    steps: fc.array(stepArb, { maxLength: 150 }),
  });

  function play(seed: number, steps: readonly { wait: number; order: Order }[]): PlayerState[] {
    const history = [createPlayer(seed, T0, T0)];
    let state = history[0];
    let now = T0;
    for (const step of steps) {
      if (state === undefined) break;
      now += step.wait;
      const result = applyOrder(state, step.order, now);
      state = result.ok ? result.state : advance(state, now).state;
      history.push(state);
    }
    return history;
  }

  /**
   * Les invariants qu'un état casse, comparé à celui d'avant : une liste vide quand tout tient.
   * Une seule vérification par partie plutôt qu'une trentaine par état : ce sont les mêmes
   * invariants, mais `expect` coûtait plus cher que la partie elle-même.
   */
  function broken(state: PlayerState, previous: PlayerState): string[] {
    const found: string[] = [];
    const check = (holds: boolean, invariant: string): void => {
      if (!holds) found.push(invariant);
    };
    for (const id of RESOURCE_IDS) {
      const amount = state.resources[id];
      check(Number.isSafeInteger(amount), `${id} : un entier`);
      check(amount >= 0, `${id} : jamais négatif`);
      check(amount <= capacity(state, id), `${id} : jamais plus que la réserve`);
    }
    check(state.now >= previous.now, "le temps ne recule pas");
    check(state.tier >= previous.tier, "le palier ne recule pas");
    check(state.tier <= MAX_RELEASED_TIER, "pas de palier non sorti");
    check(state.counters.harvests >= previous.counters.harvests, "les récoltes ne reculent pas");
    check(state.mutations.length <= 1, "une mutation au plus");
    for (const id of ORGANELLE_IDS) {
      const level = state.organelles[id];
      check(level <= BALANCE.organelles[id].maxLevel, `${id} : pas plus que le niveau maximum`);
      if (BALANCE.organelles[id].tier > state.tier) check(level === 0, `${id} : pas encore là`);
    }
    return found;
  }

  it("quoi que fasse le joueur, les invariants tiennent", () => {
    fc.assert(
      fc.property(gameArb, ({ seed, steps }) => {
        const history = play(seed, steps);
        const failures: string[] = [];
        history.forEach((state, index) => {
          const previous = history[index - 1] ?? state;
          for (const invariant of broken(state, previous))
            failures.push(`état ${String(index)} : ${invariant}`);
          // Sérialiser puis relire = identique. La comparaison exacte suffit presque toujours ;
          // quand elle dit non, `toEqual` tranche et montre la différence.
          const back = deserializeState(serializeState(state));
          if (!sameData(back, state)) expect(back).toEqual(state);
        });
        expect(failures).toEqual([]);
      }),
      { numRuns: 200 },
    );
  });

  it("rejouer les mêmes ordres redonne exactement le même état", () => {
    fc.assert(
      fc.property(gameArb, ({ seed, steps }) => {
        const first = play(seed, steps).at(-1);
        const second = play(seed, steps).at(-1);
        if (first === undefined || second === undefined) throw new Error("partie vide");
        expect(serializeState(second)).toBe(serializeState(first));
      }),
      { numRuns: 100 },
    );
  });

  it("avancer en une fois ou en deux fois donne le même état", () => {
    fc.assert(
      fc.property(
        gameArb,
        fc.integer({ min: 0, max: 600_000 }),
        fc.integer({ min: 0, max: 600_000 }),
        ({ seed, steps }, a, b) => {
          const state = play(seed, steps).at(-1);
          if (state === undefined) throw new Error("partie vide");
          const once = advance(state, state.now + a + b).state;
          const twice = advance(advance(state, state.now + a).state, state.now + a + b).state;
          expect(serializeState(twice)).toBe(serializeState(once));
        },
      ),
      { numRuns: 200 },
    );
  });

  it("refuse une sauvegarde abîmée", () => {
    const good = serializeState(atTier4());
    expect(() =>
      deserializeState(good.replace(`"version":${String(SAVE_VERSION)}`, '"version":99')),
    ).toThrow(TypeError);
    expect(() => deserializeState(good.replace('"sugar":', '"sucre":'))).toThrow(TypeError);
    expect(() => deserializeState("[]")).toThrow(TypeError);
  });
});
