/**
 * Le contre des 27 chemins dans les vrais combats : pillage d'un organisme, attaque subie, duel
 * entre humains. Aucun tirage (règle B-25) : même combat et trois graines, même issue.
 */
import { BALANCE, BANNER_IDS, PATH_IDS } from "@o27/data";
import type { PathId, TroopId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { attackBy } from "./incoming";
import {
  advance,
  applyOrder,
  counterPercent,
  createPlayer,
  DAY_MS,
  humanCard,
  isAlly,
  MICRO,
  NO_PATHS,
  nearRivals,
  oceanRivals,
  partyOf,
  resolveDuel,
  rivalPaths,
  troopAttack,
  troopDefense,
  withCrowd,
} from "./index";
import type { Battle, PlayerState, Rival } from "./index";
import { firstSortie } from "./sorties";

const SEASON = 1_800_000_000_000;
/** Jour 10, midi : l'océan, les alliances et la fourche du souffle sont ouverts. */
const NOW = SEASON + 9 * DAY_MS + 12 * 3_600_000;
const SEEDS = [3, 1_234, 987_654] as const;

function troopOf(path: PathId): TroopId {
  return BALANCE.paths.branches[path].troop;
}

/**
 * Un joueur du palier 9 qui a pris une branche, avec des cellules de cette branche. `levels` : des
 * niveaux de Vacuole en plus, pour régler la puissance sans toucher au combat. `sense` : sa
 * branche de la perception ; ses cellules sont alors celles de cette branche.
 */
function grown(
  seed: number,
  slot: number,
  path: PathId,
  count: number,
  levels = 0,
  sense: PathId | null = null,
): PlayerState {
  const born = createPlayer(seed, SEASON, NOW, { worldSeed: 27, slot });
  const ready: PlayerState = {
    ...born,
    organelles: { ...born.organelles, vacuole: born.organelles.vacuole + levels },
    tier: 9,
    energy: BALANCE.energy.max,
    paths: {
      breath: { path, at: SEASON + 4 * DAY_MS },
      sense: sense === null ? null : { path: sense, at: SEASON + 8 * DAY_MS + 3_600_000 },
      body: null,
    },
    troops: partyOf({ [troopOf(sense ?? path)]: count }),
    resources: { sugar: 300 * MICRO, bricks: 300 * MICRO, proteins: 30 * MICRO },
    shieldUntil: 0,
    nextRaidAt: NOW + 20 * DAY_MS,
  };
  return advance(ready, NOW).state;
}

/** La branche qui bat celle-ci, celle qu'elle bat. */
function beating(path: PathId): PathId {
  return (
    PATH_IDS.find(
      (other) => counterPercent(troopOf(other), { ...NO_PATHS, breath: path }) === 200,
    ) ?? path
  );
}

/** Un organisme voisin non allié, avec la branche que le sort lui a donnée. */
function organism(state: PlayerState): { rival: Rival; path: PathId } {
  for (const rival of nearRivals(state)) {
    const path = rivalPaths(state, rival.id, NOW).breath;
    if (path !== null && !rival.human && !isAlly(state, rival)) return { rival, path };
  }
  throw new Error("organisme voisin attendu");
}

/** Le résultat d'un combat, sans ce qui ne vient pas du combat. */
function issue(battle: Battle | undefined): unknown {
  return battle === undefined
    ? null
    : { won: battle.attackerWon, attacker: battle.attacker, defender: battle.defender };
}

describe("piller un organisme qui a une branche", () => {
  const target = organism(grown(7, 4, "fermentation", 1));
  const winner = beating(target.path);

  it("la branche qui bat la sienne compte double, sans la sorte de proie", () => {
    const state = grown(7, 4, winner, 30);
    const sent = applyOrder(
      state,
      { type: "sendRaid", rival: target.rival.id, party: partyOf({ [troopOf(winner)]: 30 }) },
      NOW,
    );
    if (!sent.ok) throw new Error(`ordre refusé : ${sent.error}`);
    const at = firstSortie(sent.state, "raid")?.resolveAt ?? NOW;
    const done = advance(sent.state, at);
    const battle = firstSortie(done.state, "raid")?.outcome?.battle;
    const mine = battle?.attacker.troops[0];
    expect(mine?.each).toBe(BALANCE.troops[troopOf(winner)].power * 2);
    expect(mine?.strong).toBe(true);
    expect(mine?.each).toBe(
      troopAttack(troopOf(winner), target.rival.kind, { ...NO_PATHS, breath: target.path }),
    );
  });

  it("même pillage, trois graines : même issue", () => {
    const outcomes = SEEDS.map((seed) => {
      const state = grown(seed, 4, winner, 30);
      const sent = applyOrder(
        state,
        { type: "sendRaid", rival: target.rival.id, party: partyOf({ [troopOf(winner)]: 30 }) },
        NOW,
      );
      if (!sent.ok) throw new Error(`ordre refusé : ${sent.error}`);
      const done = advance(sent.state, firstSortie(sent.state, "raid")?.resolveAt ?? NOW).state;
      return issue(firstSortie(done, "raid")?.outcome?.battle);
    });
    expect(outcomes[0]).not.toBeNull();
    expect(outcomes[1]).toEqual(outcomes[0]);
    expect(outcomes[2]).toEqual(outcomes[0]);
  });
});

describe("subir l'attaque d'un organisme qui a une branche", () => {
  it("les cellules de branche défendent selon le contre, et l'issue ne dépend d'aucune graine", () => {
    const probe = grown(7, 4, "photosynthesis", 1);
    const { rival } = organism(probe);
    // Ses deux branches : au jour 10, la perception se voit aussi.
    const foe = rivalPaths(probe, rival.id, NOW);
    expect(foe.sense).not.toBeNull();
    for (const mine of PATH_IDS) {
      const sense = BALANCE.paths.branches[mine].fork === "sense";
      const results = SEEDS.map((seed) => {
        // Une branche de la perception se prend après un souffle : la Lumière, ici.
        const state = sense
          ? grown(seed, 4, "photosynthesis", 40, 0, mine)
          : grown(seed, 4, mine, 40);
        const step = attackBy(state, rival, NOW);
        const event = step.events[0];
        const battle =
          event?.type === "attackSuffered" || event?.type === "attackRepelled"
            ? event.battle
            : undefined;
        return { battle, troops: step.state.troops };
      });
      const each = results[0]?.battle?.defender.troops[0]?.each;
      expect(results[0]?.battle?.defender.troops[0]?.troop).toBe(troopOf(mine));
      expect(each).toBe(troopDefense(troopOf(mine), foe));
      expect(issue(results[1]?.battle)).toEqual(issue(results[0]?.battle));
      expect(issue(results[2]?.battle)).toEqual(issue(results[0]?.battle));
      expect(results[1]?.troops).toEqual(results[0]?.troops);
    }
  });
});

describe("le duel entre deux humains qui ont des branches", () => {
  /**
   * Deux humains voisins sous deux bannières ; l'attaquant envoie ses cellules de branche.
   * `senses` : leurs branches de la perception, s'ils en ont pris une.
   */
  function duel(
    seed: number,
    attacker: PathId,
    defender: PathId,
    senses: readonly [PathId, PathId] | null = null,
  ) {
    const flag = (index: number) => BANNER_IDS[index] ?? "mer";
    const alone = grown(seed, 4, attacker, 40, 0, senses?.[0] ?? null);
    const near = oceanRivals(alone)[0];
    if (near === undefined) throw new Error("voisin attendu");
    const d0 = grown(seed + 1, Number(near.id.slice(2)), defender, 20, 30, senses?.[1] ?? null);
    const withFlag = (state: PlayerState, index: number): PlayerState =>
      state.alliance === null
        ? state
        : { ...state, alliance: { ...state.alliance, banner: flag(index) } };
    const a1 = withFlag(alone, 0);
    const d1 = withFlag(d0, 1);
    const a = withCrowd(a1, { cards: [humanCard(d1)] });
    const d = withCrowd(d1, { cards: [humanCard(a1)] });
    const sent = applyOrder(
      a,
      {
        type: "sendRaid",
        rival: `o:${String(d.slot)}`,
        party: partyOf({ [troopOf(senses?.[0] ?? attacker)]: 40 }),
      },
      NOW,
      { opponent: d },
    );
    if (!sent.ok) throw new Error(`ordre refusé : ${sent.error}`);
    return resolveDuel({ attack: "x", attacker: sent.state, defender: d, helpers: [] });
  }

  it("chaque camp compte le contre face à la branche de l'autre", () => {
    const result = duel(7, "photosynthesis", "fermentation");
    const battle = firstSortie(result.attacker.state, "raid")?.outcome?.battle;
    // La Photosynthèse bat la Fermentation : ×2 à l'attaque, ×½ pour la défense d'en face.
    expect(battle?.attacker.troops[0]?.each).toBe(BALANCE.troops.diatom.power * 2);
    expect(battle?.defender.troops[0]?.each).toBe(Math.ceil(BALANCE.troops.metopus.defense / 2));
  });

  it("même duel, trois graines : même issue", () => {
    for (const [attacker, defender] of [
      ["photosynthesis", "fermentation"],
      ["fermentation", "photosynthesis"],
      ["chemosynthesis", "chemosynthesis"],
    ] as const) {
      const outcomes = SEEDS.map((seed) => {
        const result = duel(seed, attacker, defender);
        return {
          summary: result.summary,
          battle: issue(firstSortie(result.attacker.state, "raid")?.outcome?.battle),
        };
      });
      expect(outcomes[0]?.summary?.fought).toBe(true);
      expect(outcomes[1]).toEqual(outcomes[0]);
      expect(outcomes[2]).toEqual(outcomes[0]);
    }
  });

  it("à la perception aussi : l'Œil compte double contre la Boussole, qui compte moitié", () => {
    const result = duel(7, "fermentation", "fermentation", ["ocellus", "magnetosomes"]);
    const battle = firstSortie(result.attacker.state, "raid")?.outcome?.battle;
    const nauplius = BALANCE.troops.nauplius.defense;
    expect(battle?.attacker.troops[0]?.troop).toBe("erythropsidinium");
    expect(battle?.attacker.troops[0]?.each).toBe(BALANCE.troops.erythropsidinium.power * 2);
    expect(battle?.attacker.troops[0]?.strong).toBe(true);
    expect(battle?.defender.troops[0]?.each).toBe(Math.ceil(nauplius / 2));
  });

  it("même duel de la perception, trois graines : même issue", () => {
    for (const senses of [
      ["ocellus", "magnetosomes"],
      ["magnetosomes", "ocellus"],
      ["pseudopods", "pseudopods"],
    ] as const) {
      const outcomes = SEEDS.map((seed) => {
        const result = duel(seed, "photosynthesis", "chemosynthesis", senses);
        return {
          summary: result.summary,
          battle: issue(firstSortie(result.attacker.state, "raid")?.outcome?.battle),
        };
      });
      expect(outcomes[0]?.summary?.fought).toBe(true);
      expect(outcomes[1]).toEqual(outcomes[0]);
      expect(outcomes[2]).toEqual(outcomes[0]);
    }
  });
});
