// Le résultat de la saison d'une partie figée (R-139, étape A) : ce que le classement, le podium
// et l'écran de fermeture lisent, calculé par les règles.
import { BALANCE, MUTATION_IDS, RANKING_IDS, SEASON_DAYS } from "@o27/data";
import type { MutationId } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  advance,
  apexLineage,
  createPlayer,
  DAY_MS,
  playerScore,
  seasonRankKey,
  seasonResult,
  speciesOf,
} from "./index";
import type { PlayerState, SeasonResult } from "./index";

const SEASON = 1_800_000_000_000;
const END = SEASON + SEASON_DAYS * DAY_MS;

function mutationOf(family: string): MutationId {
  const found = MUTATION_IDS.find((id) => BALANCE.mutations[id].family === family);
  if (found === undefined) throw new Error(`mutation attendue : ${family}`);
  return found;
}

/** Une partie figée à la fin, avec des mutations choisies dans cet ordre. */
function frozen(mutations: readonly MutationId[], apex: PlayerState["apex"] = null): PlayerState {
  const born = createPlayer(5, SEASON, SEASON, { worldSeed: 27, slot: 12 });
  const state: PlayerState = { ...born, mutations, apex, zone: 3 };
  return advance(state, END).state;
}

let plain: SeasonResult | undefined;

/**
 * Le résultat de la partie figée sans mutation. La partie est déterministe : elle n'est jouée
 * qu'une fois. La rejouer pour chaque cas des tests de propriété coûtait six saisons entières par
 * cas, et dépassait la limite de temps quand la machine était chargée.
 */
function plainResult(): SeasonResult {
  plain ??= Object.freeze(seasonResult(frozen([])));
  return plain;
}

function result(over: Partial<SeasonResult>): SeasonResult {
  return { ...plainResult(), ...over };
}

describe("le résultat de la saison", () => {
  it("garde ce que le podium montre : nom, place, bannière, scores, choix et troupes tuées", () => {
    const predation = mutationOf("predation");
    const mobility = mutationOf("mobility");
    const state = frozen([mobility, predation]);
    const got = seasonResult(state);
    expect(got.name).toBe(speciesOf(state).name);
    expect(got.slot).toBe(12);
    expect(got.banner).toBe(state.alliance?.banner ?? null);
    for (const id of RANKING_IDS) expect(got.scores[id]).toBe(playerScore(state, id));
    expect(got.kills).toBe(state.counters.duelPoints);
    expect(got.mutations).toEqual([mobility, predation]);
    expect(got.zone).toBe(3);
    expect(got.nucleus).toBe(state.organelles.nucleus);
    expect(got.lineage).toBe(apexLineage(state));
  });

  it("dit les deux familles les plus fortes, avec leur nombre de gènes ; l'ordre des familles départage", () => {
    const predation = mutationOf("predation");
    const mobility = mutationOf("mobility");
    const got = seasonResult(frozen([mobility, predation, predation]));
    expect(got.families).toEqual([
      { family: "predation", genes: 2 },
      { family: "mobility", genes: 1 },
    ]);
    expect(seasonResult(frozen([])).families).toEqual([]);
  });

  it("une sortie des eaux finie compte, avec son jour ; une sortie en cours ne compte pas", () => {
    const landedAt = SEASON + 21 * DAY_MS + 5000;
    const landed = seasonResult(frozen([], { endsAt: landedAt, place: 2 }));
    expect(landed.landed).toBe(true);
    expect(landed.landedDay).toBe(22);
    const swimming = seasonResult(frozen([], { endsAt: END + 1000, place: 0 }));
    expect(swimming.landed).toBe(false);
    expect(swimming.landedDay).toBeNull();
  });
});

describe("la clé de classement de la saison", () => {
  const place = { world: 1, slot: 4, takenAt: SEASON + 1000 };
  const key = (over: Partial<SeasonResult>, at = place) => seasonRankKey(result(over), at);
  const scores = (power: number, cell: number) => ({
    ...plainResult().scores,
    power,
    cell,
  });

  it("les sortis des eaux d'abord, même moins puissants", () => {
    expect(key({ landed: true, scores: scores(10, 1) }) > key({ scores: scores(99_999, 1) })).toBe(
      true,
    );
  });

  it("puis la puissance, puis la cellule, puis la place prise le plus tôt, puis le monde et la place", () => {
    expect(key({ scores: scores(20, 1) }) > key({ scores: scores(19, 900) })).toBe(true);
    expect(key({ scores: scores(20, 5) }) > key({ scores: scores(20, 4) })).toBe(true);
    const same = { scores: scores(20, 5) };
    expect(key(same, place) > key(same, { ...place, takenAt: place.takenAt + 1 })).toBe(true);
    expect(key(same, place) > key(same, { ...place, world: 2 })).toBe(true);
    expect(key(same, place) > key(same, { ...place, slot: 5 })).toBe(true);
  });

  it("deux joueurs n'ont jamais la même clé, et elle ne dépend d'aucun hasard", () => {
    fc.assert(
      fc.property(
        fc.record({
          world: fc.integer({ min: 1, max: 999 }),
          slot: fc.integer({ min: 0, max: 499 }),
        }),
        fc.record({
          world: fc.integer({ min: 1, max: 999 }),
          slot: fc.integer({ min: 0, max: 499 }),
        }),
        fc.nat({ max: 10_000_000 }),
        (one, other, power) => {
          const at = (where: { world: number; slot: number }) => ({ ...where, takenAt: SEASON });
          const a = key({ scores: scores(power, 3) }, at(one));
          const b = key({ scores: scores(power, 3) }, at(other));
          expect(a === b).toBe(one.world === other.world && one.slot === other.slot);
          expect(key({ scores: scores(power, 3) }, at(one))).toBe(a);
        },
      ),
    );
  });

  it("garde l'ordre des nombres, même de tailles différentes", () => {
    fc.assert(
      fc.property(fc.nat({ max: 2 ** 50 }), fc.nat({ max: 2 ** 50 }), (one, other) => {
        fc.pre(one !== other);
        expect(key({ scores: scores(one, 0) }) > key({ scores: scores(other, 0) })).toBe(
          one > other,
        );
      }),
    );
  });
});
