/**
 * Les 27 chemins, fourche du corps (RJ-08) : le choix au jour 17, après celui de la perception et
 * sans retour ; ses troupes ; ses effets (défense, entretien, attaque), et rien d'autre ; le
 * contre ×2 / ×½ du corps dans les vrais combats, sans tirage (B-25) ; le corps des organismes.
 */
import { BALANCE, BANNER_IDS, PREY_KINDS, STAT_IDS, UNOPENED_ORDERS } from "@o27/data";
import type { Order, PathId, TroopId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { attackBy } from "./incoming";
import {
  advance,
  anoxiaProof,
  applyOrder,
  counterPercent,
  createPlayer,
  DAY_MS,
  evolutionPercent,
  defensePower,
  forkBranches,
  forkDay,
  foePower,
  humanCard,
  isAlly,
  MICRO,
  modifierPercent,
  NO_PATHS,
  nearRivals,
  nucleusPercent,
  oceanRivals,
  organismPaths,
  partyOf,
  resolveDuel,
  rivalPaths,
  spyPower,
  troopAttack,
  troopDefense,
  troopShown,
  upkeepRate,
  warningMinutes,
  withCrowd,
} from "./index";
import type { Battle, OrderErrorCode, PlayerState, Rival } from "./index";
import { compoundPercent } from "./stats";
import { firstSortie } from "./sorties";

const SEASON = 1_800_000_000_000;
/** Jour 18, une heure après minuit : les trois fourches (jours 4, 9 et 17) sont passées. */
const NOW = SEASON + 17 * DAY_MS + 3_600_000;
const PREVIEW = { preview: true } as const;
const BODY = forkBranches("body");
const SEEDS = [3, 1_234, 987_654] as const;

function troopOf(path: PathId): TroopId {
  return BALANCE.paths.branches[path].troop;
}

/**
 * Un joueur du palier du corps, riche, qui a pris le souffle et (ou non) la perception. `body` :
 * sa branche du corps, s'il en a pris une.
 */
function ready(
  tier: number = BALANCE.paths.forks.body.tier,
  sense: PathId | null = "ocellus",
  body: PathId | null = null,
  now = NOW,
): PlayerState {
  const base = createPlayer(7, SEASON, now, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier,
    firstRaidDone: true,
    organelles: { ...base.organelles, mitochondrion: 3, vacuole: 8, nursery: 4, receptor: 3 },
    resources: { sugar: 9_000 * MICRO, bricks: 9_000 * MICRO, proteins: 900 * MICRO },
    paths: {
      breath: { path: "fermentation", at: SEASON + 4 * DAY_MS },
      sense: sense === null ? null : { path: sense, at: SEASON + 9 * DAY_MS },
      body: body === null ? null : { path: body, at: SEASON + 16 * DAY_MS + 3_600_000 },
    },
  };
}

function run(state: PlayerState, order: Order, context = PREVIEW): PlayerState {
  const result = applyOrder(state, order, state.now, context);
  if (!result.ok) throw new Error(`ordre refusé : ${result.error}`);
  return result.state;
}

function refusal(state: PlayerState, order: Order, context = PREVIEW): OrderErrorCode | null {
  const result = applyOrder(state, order, state.now, context);
  return result.ok ? null : result.error;
}

function choose(path: PathId): Order {
  return { type: "choosePath", path };
}

describe("choisir sa branche (fourche du corps)", () => {
  it("la fourche n'est pas ouverte : sans aperçu, le choix est refusé à tous (B-23, ADR 0077)", () => {
    expect(UNOPENED_ORDERS).toContain("choosePath");
    for (const tier of [11, 12, 13]) {
      for (const path of BODY) {
        expect(refusal(ready(tier), choose(path), {} as typeof PREVIEW)).toBe("locked");
      }
    }
  });

  it("avec l'aperçu : au palier 11 seulement, et après le choix de la perception", () => {
    expect(BALANCE.paths.forks.body.tier).toBe(11);
    expect(forkDay("body")).toBe(17);
    // La perception prise, mais pas encore le palier du corps (jour 16).
    const day16 = SEASON + 15 * DAY_MS + 3_600_000;
    expect(refusal(ready(10, "ocellus", null, day16), choose("shell"))).toBe("locked");
    // Le palier, mais pas encore de perception : les fourches se tranchent dans l'ordre.
    expect(refusal(ready(11, null), choose("shell"))).toBe("locked");
    const result = applyOrder(ready(), choose("shell"), NOW, PREVIEW);
    if (!result.ok) throw new Error(result.error);
    expect(result.state.paths.body).toEqual({ path: "shell", at: NOW });
    expect(result.state.paths.sense?.path).toBe("ocellus");
    expect(result.events).toContainEqual({
      type: "pathChosen",
      at: NOW,
      fork: "body",
      path: "shell",
    });
  });

  it("le choix est sans retour : aucune branche des trois fourches ne se reprend", () => {
    const chosen = run(ready(), choose("colony"));
    for (const path of [...forkBranches("breath"), ...forkBranches("sense"), ...BODY]) {
      expect(refusal(chosen, choose(path))).toBe("alreadyChosen");
    }
  });

  it("une branche fermée n'a aucun ordre possible ; celles des autres fourches restent", () => {
    for (const path of BODY) {
      const before = ready();
      for (const other of BODY) {
        const troop = troopOf(other);
        expect(refusal(before, { type: "trainTroop", troop, count: 1 })).toBe("locked");
        expect(troopShown(before, troop)).toBe(false);
      }
      const chosen = run(before, choose(path));
      const mine = troopOf(path);
      expect(troopShown(chosen, mine)).toBe(true);
      expect(run(chosen, { type: "trainTroop", troop: mine, count: 1 }).training).not.toBeNull();
      for (const other of BODY.filter((entry) => entry !== path).map(troopOf)) {
        expect(refusal(chosen, { type: "trainTroop", troop: other, count: 1 })).toBe("pathClosed");
        expect(troopShown(chosen, other)).toBe(false);
      }
      expect(troopShown(chosen, "metopus")).toBe(true);
      expect(troopShown(chosen, "erythropsidinium")).toBe(true);
    }
  });
});

describe("ce que change chaque branche du corps, et rien d'autre (ADR 0069, aucun malus)", () => {
  /** Le même joueur, avec des cellules filles, avec ou sans cette branche du corps. */
  const armed = (body: PathId | null) => ({
    ...ready(11, "ocellus", body),
    troops: partyOf({ metopus: 40, erythropsidinium: 20, chaetognath: 10 }),
  });

  it("la Coque défend 15 % mieux : la défense d'une attaque subie le compte", () => {
    const plain = armed(null);
    const shell = armed("shell");
    expect(modifierPercent(shell, "defense")).toBe(modifierPercent(plain, "defense") + 15);
    expect(defensePower(shell)).toBeGreaterThan(defensePower(plain));
  });

  // La règle de l'entretien déjà réduit (ADR 0093) : les réductions d'entretien se multiplient.
  // Ces deux tests figeaient l'addition (« le pourcentage d'avant, plus celui de la Colonie ») ;
  // ils disent maintenant que la Colonie retire son pourcentage de l'entretien déjà réduit.
  it("la Colonie nourrit toutes ses cellules filles moins cher, de son pourcentage", () => {
    const plain = armed(null);
    const colony = armed("colony");
    const [effect] = BALANCE.paths.branches.colony.effects;
    expect(effect?.stat).toBe("upkeep");
    expect(effect?.percent).toBeLessThan(0);
    // Seule, elle retire son chiffre, comme avec l'addition.
    expect(modifierPercent(plain, "upkeep")).toBe(0);
    expect(modifierPercent(colony, "upkeep")).toBe(effect?.percent);
    // Avec le Noyau et Sobriété, elle se retire de ce qu'ils ont laissé.
    const stacked = (state: PlayerState): PlayerState => ({
      ...state,
      organelles: { ...state.organelles, nucleus: 16 },
      evolutions: { ...state.evolutions, frugal: 10 },
    });
    const others = [
      nucleusPercent(stacked(plain), "upkeep"),
      evolutionPercent(stacked(plain), "upkeep"),
    ];
    expect(modifierPercent(stacked(plain), "upkeep")).toBe(compoundPercent(others));
    expect(modifierPercent(stacked(colony), "upkeep")).toBe(
      compoundPercent([...others, effect?.percent ?? 0]),
    );
    expect(upkeepRate(colony)).toBeLessThan(upkeepRate(plain));
    // Toutes les cellules filles : un rang de plus, la même baisse.
    const more = (state: PlayerState) => ({
      ...state,
      troops: { ...state.troops, volvox: 0, ostracod: 15 },
    });
    expect(upkeepRate(more(colony))).toBeLessThan(upkeepRate(more(plain)));
  });

  // ADR 0079 : la Colonie, sans risque, ne doit plus être la branche qui fait tout. Quand les
  // bonus d'entretien s'additionnaient, ses points se retiraient d'un entretien déjà réduit et
  // l'allégeaient bien plus que leur chiffre (−10 points y valaient −22 à −26 % d'entretien réel,
  // journal d'équilibrage, RJ-09), puis plus du tout une fois la pile au plancher de −75 %
  // (journal, 10/12/2026). Avec la règle de l'entretien déjà réduit (ADR 0093), son chiffre dit
  // ce qu'elle fait, quelle que soit la pile : −2 % d'entretien réel, à l'arrondi près.
  it("quelle que soit la pile des autres réductions, la Colonie allège l'entretien de son chiffre", () => {
    const percent = BALANCE.paths.branches.colony.effects[0]?.percent ?? 0;
    // Un Noyau du niveau 1 au niveau 31 : de 0 à −60 % d'entretien sans la Colonie.
    for (const nucleus of [1, 10, 20, 28, 31]) {
      const grown = (body: PathId | null) => {
        const state = armed(body);
        return { ...state, organelles: { ...state.organelles, nucleus } };
      };
      const plain = grown(null);
      expect(modifierPercent(plain, "upkeep")).toBeGreaterThan(BALANCE.modifierFloorPercent);
      const kept = upkeepRate(grown("colony")) / upkeepRate(plain);
      // Le pourcentage d'entretien est arrondi au point : un demi-point sur 40 % au moins.
      expect(Math.abs(kept - (100 + percent) / 100)).toBeLessThanOrEqual(0.0125);
    }
  });

  it("le Grand prédateur attaque 15 % plus fort : les gardes qu'il affronte en sont affaiblies", () => {
    const plain = armed(null);
    const predator = armed("greatPredator");
    expect(modifierPercent(predator, "attack")).toBe(modifierPercent(plain, "attack") + 15);
    expect(foePower(predator, 10_000)).toBeLessThan(foePower(plain, 10_000));
  });

  it("chaque branche ne touche que sa statistique : ni espion, ni préavis, ni air, ni autre bonus", () => {
    const plain = armed(null);
    for (const path of BODY) {
      const chosen = armed(path);
      const own = BALANCE.paths.branches[path].effects.map((effect) => effect.stat);
      for (const stat of STAT_IDS.filter((entry) => !own.includes(entry))) {
        expect(modifierPercent(chosen, stat)).toBe(modifierPercent(plain, stat));
      }
      expect(spyPower(chosen)).toBe(spyPower(plain));
      expect(warningMinutes(chosen)).toBe(warningMinutes(plain));
      expect(anoxiaProof(chosen)).toBe(anoxiaProof(plain));
    }
  });
});

describe("les troupes du corps : le contre, jamais la sorte de proie", () => {
  it("contre une proie (aucune branche), elles comptent ×1 quelle que soit sa sorte", () => {
    for (const path of BODY) {
      const troop = troopOf(path);
      for (const kind of PREY_KINDS) {
        expect(troopAttack(troop, kind)).toBe(BALANCE.troops[troop].power);
        expect(troopAttack(troop, kind, NO_PATHS)).toBe(BALANCE.troops[troop].power);
      }
      expect(troopDefense(troop)).toBe(BALANCE.troops[troop].defense);
    }
  });

  it("le cercle : chacune compte double contre celle qu'elle bat, moitié contre l'autre", () => {
    for (const path of BODY) {
      const troop = troopOf(path);
      const power = BALANCE.troops[troop].power;
      const defense = BALANCE.troops[troop].defense;
      for (const theirs of BODY) {
        const percent = counterPercent(troop, { ...NO_PATHS, body: theirs }) ?? 100;
        expect([50, 100, 200]).toContain(percent);
        expect(troopAttack(troop, "soft", { ...NO_PATHS, body: theirs })).toBe(
          Math.ceil((power * percent) / 100),
        );
        expect(troopDefense(troop, { ...NO_PATHS, body: theirs })).toBe(
          Math.ceil((defense * percent) / 100),
        );
      }
    }
  });
});

/** Un joueur du palier 11 à cet instant, qui a pris un corps et a des cellules de ce corps. */
function equipped(
  seed: number,
  slot: number,
  body: PathId,
  count: number,
  now: number,
): PlayerState {
  const born = createPlayer(seed, SEASON, now, { worldSeed: 27, slot });
  return {
    ...born,
    tier: 11,
    firstRaidDone: true,
    energy: BALANCE.energy.max,
    paths: {
      breath: { path: "photosynthesis", at: SEASON + 4 * DAY_MS },
      sense: { path: "pseudopods", at: SEASON + 9 * DAY_MS },
      body: { path: body, at: SEASON + 16 * DAY_MS + 3_600_000 },
    },
    troops: partyOf({ [troopOf(body)]: count }),
    resources: { sugar: 3_000 * MICRO, bricks: 3_000 * MICRO, proteins: 300 * MICRO },
    shieldUntil: 0,
    nextRaidAt: NOW + 20 * DAY_MS,
  };
}

/** Le même, au jour 18. `levels` : des niveaux de Vacuole en plus, sans toucher au combat. */
function grown(seed: number, slot: number, body: PathId, count: number, levels = 0): PlayerState {
  const state = equipped(seed, slot, body, count, NOW);
  const organelles = { ...state.organelles, vacuole: state.organelles.vacuole + levels };
  return advance({ ...state, organelles }, NOW).state;
}

/** Le résultat d'un combat, sans ce qui ne vient pas du combat. */
function issue(battle: Battle | undefined): unknown {
  return battle === undefined
    ? null
    : { won: battle.attackerWon, attacker: battle.attacker, defender: battle.defender };
}

/** Un organisme voisin non allié, et le corps que la graine lui a donné. */
function organism(state: PlayerState): { rival: Rival; body: PathId } {
  for (const rival of nearRivals(state)) {
    const body = rivalPaths(state, rival.id, NOW).body;
    if (body !== null && !rival.human && !isAlly(state, rival)) return { rival, body };
  }
  throw new Error("organisme voisin attendu");
}

/** Le corps qui bat celui-ci. */
function beating(body: PathId): PathId {
  const found = BODY.find((path) => counterPercent(troopOf(path), { ...NO_PATHS, body }) === 200);
  if (found === undefined) throw new Error("un corps qui le bat");
  return found;
}

describe("piller un organisme qui a un corps", () => {
  const target = organism(grown(7, 4, "shell", 1));
  const winner = beating(target.body);

  function raid(seed: number): Battle | undefined {
    const state = grown(seed, 4, winner, 30);
    const party = partyOf({ [troopOf(winner)]: 30 });
    const sent = applyOrder(state, { type: "sendRaid", rival: target.rival.id, party }, NOW);
    if (!sent.ok) throw new Error(`ordre refusé : ${sent.error}`);
    const fought = advance(sent.state, firstSortie(sent.state, "raid")?.resolveAt ?? NOW).state;
    return firstSortie(fought, "raid")?.outcome?.battle;
  }

  it("le corps qui bat le sien compte double, sans sorte de proie", () => {
    const mine = raid(7)?.attacker.troops[0];
    expect(mine?.troop).toBe(troopOf(winner));
    expect(mine?.each).toBe(BALANCE.troops[troopOf(winner)].power * 2);
    expect(mine?.strong).toBe(true);
  });

  it("même pillage, trois graines : même issue", () => {
    const outcomes = SEEDS.map((seed) => issue(raid(seed)));
    expect(outcomes[0]).not.toBeNull();
    expect(outcomes[1]).toEqual(outcomes[0]);
    expect(outcomes[2]).toEqual(outcomes[0]);
  });
});

describe("subir l'attaque d'un organisme qui a un corps", () => {
  it("les cellules du corps défendent selon le contre, sans graine dans l'issue", () => {
    const { rival, body } = organism(grown(7, 4, "shell", 1));
    const foe = rivalPaths(grown(7, 4, "shell", 1), rival.id, NOW);
    expect(foe.body).toBe(body);
    for (const mine of BODY) {
      const results = SEEDS.map((seed) => {
        const step = attackBy(grown(seed, 4, mine, 40), rival, NOW);
        const event = step.events[0];
        const battle =
          event?.type === "attackSuffered" || event?.type === "attackRepelled"
            ? event.battle
            : undefined;
        return { battle, troops: step.state.troops };
      });
      expect(results[0]?.battle?.defender.troops[0]?.troop).toBe(troopOf(mine));
      expect(results[0]?.battle?.defender.troops[0]?.each).toBe(troopDefense(troopOf(mine), foe));
      expect(issue(results[1]?.battle)).toEqual(issue(results[0]?.battle));
      expect(issue(results[2]?.battle)).toEqual(issue(results[0]?.battle));
      expect(results[1]?.troops).toEqual(results[0]?.troops);
    }
  });
});

describe("le duel entre deux humains qui ont un corps", () => {
  function duel(seed: number, attacker: PathId, defender: PathId) {
    const flag = (index: number) => BANNER_IDS[index] ?? "mer";
    const alone = grown(seed, 4, attacker, 40);
    const near = oceanRivals(alone)[0];
    if (near === undefined) throw new Error("voisin attendu");
    const d0 = grown(seed + 1, Number(near.id.slice(2)), defender, 20, 30);
    const withFlag = (state: PlayerState, index: number): PlayerState =>
      state.alliance === null
        ? state
        : { ...state, alliance: { ...state.alliance, banner: flag(index) } };
    const a1 = withFlag(alone, 0);
    const d1 = withFlag(d0, 1);
    const a = withCrowd(a1, { cards: [humanCard(d1)] });
    const d = withCrowd(d1, { cards: [humanCard(a1)] });
    const party = partyOf({ [troopOf(attacker)]: 40 });
    const order: Order = { type: "sendRaid", rival: `o:${String(d.slot)}`, party };
    const sent = applyOrder(a, order, NOW, { opponent: d });
    if (!sent.ok) throw new Error(`ordre refusé : ${sent.error}`);
    return resolveDuel({ attack: "x", attacker: sent.state, defender: d, helpers: [] });
  }

  it("la Coque arrête le Grand prédateur : ses Peignes comptent moitié, ses Cuirassées double", () => {
    const battle = firstSortie(duel(7, "greatPredator", "shell").attacker.state, "raid")?.outcome
      ?.battle;
    expect(battle?.attacker.troops[0]?.troop).toBe("ctenophore");
    expect(battle?.attacker.troops[0]?.each).toBe(Math.ceil(BALANCE.troops.ctenophore.power / 2));
    expect(battle?.attacker.troops[0]?.strong).toBe(false);
    expect(battle?.defender.troops[0]?.each).toBe(BALANCE.troops.coccolithophore.defense * 2);
  });

  it("le Grand prédateur dévore la Colonie", () => {
    const battle = firstSortie(duel(7, "greatPredator", "colony").attacker.state, "raid")?.outcome
      ?.battle;
    expect(battle?.attacker.troops[0]?.each).toBe(BALANCE.troops.ctenophore.power * 2);
    expect(battle?.attacker.troops[0]?.strong).toBe(true);
    expect(battle?.defender.troops[0]?.each).toBe(Math.ceil(BALANCE.troops.volvox.defense / 2));
  });

  it("même duel du corps, trois graines : même issue", () => {
    for (const [attacker, defender] of [
      ["colony", "shell"],
      ["shell", "colony"],
      ["greatPredator", "greatPredator"],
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
});

describe("le corps des organismes simulés", () => {
  it("ne se voit qu'à partir du jour 17, tiré après le souffle et la perception", () => {
    for (let slot = 0; slot < 50; slot += 1) {
      expect(organismPaths(27, slot, 16).body).toBeNull();
      const seen = organismPaths(27, slot, 17);
      expect(BODY).toContain(seen.body);
      expect(seen.breath).toBe(organismPaths(27, slot, 16).breath);
      expect(seen.sense).toBe(organismPaths(27, slot, 16).sense);
    }
  });

  it("un pillage parti avant le jour 17 garde ce qu'il a vu au départ : pas encore de corps", () => {
    const { rival } = organism(grown(7, 4, "shell", 1));
    const winner = beating(rivalPaths(grown(7, 4, "shell", 1), rival.id, NOW).body ?? "shell");
    // Le départ, une minute avant minuit du jour 16 ; le combat, après minuit.
    const departure = SEASON + 16 * DAY_MS - 60_000;
    const state = equipped(7, 4, winner, 30, departure);
    expect(rivalPaths(state, rival.id, departure).body).toBeNull();
    const party = partyOf({ [troopOf(winner)]: 30 });
    const sent = applyOrder(state, { type: "sendRaid", rival: rival.id, party }, departure);
    if (!sent.ok) throw new Error(`ordre refusé : ${sent.error}`);
    const resolveAt = firstSortie(sent.state, "raid")?.resolveAt ?? 0;
    expect(resolveAt).toBeGreaterThan(SEASON + 16 * DAY_MS);
    const battle = firstSortie(advance(sent.state, resolveAt).state, "raid")?.outcome?.battle;
    // Sans corps en face au départ : ×1, ni contre ni sorte de proie.
    expect(battle?.attacker.troops[0]?.each).toBe(BALANCE.troops[troopOf(winner)].power);
  });
});
