/**
 * Les 27 chemins, fourche de la perception (RJ-07) : le choix au jour 9, après celui du souffle et
 * sans retour ; ses troupes ; ses effets (trajets, butin, défense) ; l'espionnage de l'Œil, deux
 * niveaux plus haut pour espionner comme pour déjouer ; son préavis d'attaque de 30 minutes.
 */
import { BALANCE, BANNER_IDS, UNOPENED_ORDERS } from "@o27/data";
import type { Order, PathId, TroopId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  anoxiaProof,
  applyOrder,
  attackWarning,
  cellFree,
  createPlayer,
  DAY_MS,
  forkBranches,
  humanCard,
  isAlly,
  MICRO,
  modifierPercent,
  moveBlocked,
  nearRivals,
  oceanRivals,
  partyOf,
  pathSpyLevels,
  playerCell,
  preyOffer,
  rivalReceptors,
  spiedLevel,
  spyPower,
  travelMs,
  troopShown,
  visiblePrey,
  warningMinutes,
  withCrowd,
} from "./index";
import { rivalSeen, spyOn } from "./spy";
import type { OrderErrorCode, PlayerState } from "./index";
import { compoundPercent } from "./stats";
import { firstSortie } from "./sorties";

const SEASON = 1_800_000_000_000;
/** Jour 10 : les fourches du souffle (jour 4) et de la perception (jour 9) sont passées. */
const NOW = SEASON + 9 * DAY_MS + 3_600_000;
const PREVIEW = { preview: true } as const;
const MINUTE = 60_000;
const SENSE = forkBranches("sense");

/** Un joueur du palier de la perception, riche, qui a pris (ou non) sa branche du souffle. */
function ready(
  tier: number = BALANCE.paths.forks.sense.tier,
  breath: PathId | null = "fermentation",
  slot = 4,
  seed = 7,
  now = NOW,
): PlayerState {
  const base = createPlayer(seed, SEASON, now, { worldSeed: 27, slot });
  return {
    ...base,
    tier,
    organelles: { ...base.organelles, mitochondrion: 3, vacuole: 6, nursery: 3, receptor: 3 },
    resources: { sugar: 5_000 * MICRO, bricks: 5_000 * MICRO, proteins: 500 * MICRO },
    spies: 6,
    spiesAt: now,
    paths: {
      breath: breath === null ? null : { path: breath, at: SEASON + 4 * DAY_MS },
      sense: null,
      body: null,
    },
  };
}

/** Le même joueur, qui a pris cette branche de la perception. */
function seeing(path: PathId | null, state: PlayerState = ready()): PlayerState {
  return {
    ...state,
    paths: { ...state.paths, sense: path === null ? null : { path, at: SEASON + 8 * DAY_MS } },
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

function troopOf(path: PathId): TroopId {
  return BALANCE.paths.branches[path].troop;
}

describe("choisir sa branche (fourche de la perception)", () => {
  it("la fourche n'est pas ouverte : sans aperçu, le choix est refusé à tous (B-23, ADR 0077)", () => {
    expect(UNOPENED_ORDERS).toContain("choosePath");
    for (const tier of [9, 13]) {
      for (const path of SENSE) {
        expect(refusal(ready(tier), choose(path), {} as typeof PREVIEW)).toBe("locked");
      }
    }
  });

  it("avec l'aperçu : au palier 9 seulement, et après le choix du souffle", () => {
    expect(BALANCE.paths.forks.sense.tier).toBe(9);
    // Le souffle pris, mais pas encore le palier de la perception (jour 8).
    const day8 = SEASON + 7 * DAY_MS + 3_600_000;
    expect(refusal(ready(8, "fermentation", 4, 7, day8), choose("ocellus"))).toBe("locked");
    // Le palier, mais pas encore de souffle : les fourches se tranchent dans l'ordre.
    expect(refusal(ready(9, null), choose("ocellus"))).toBe("locked");
    const result = applyOrder(ready(), choose("ocellus"), NOW, PREVIEW);
    if (!result.ok) throw new Error(result.error);
    expect(result.state.paths.sense).toEqual({ path: "ocellus", at: NOW });
    expect(result.state.paths.breath?.path).toBe("fermentation");
    expect(result.events).toContainEqual({
      type: "pathChosen",
      at: NOW,
      fork: "sense",
      path: "ocellus",
    });
  });

  it("le choix est sans retour : aucune branche des deux fourches ne se reprend", () => {
    const chosen = run(ready(), choose("pseudopods"));
    for (const path of [...forkBranches("breath"), ...SENSE]) {
      expect(refusal(chosen, choose(path))).toBe("alreadyChosen");
    }
    // Le corps, lui, attend son palier.
    for (const path of forkBranches("body")) expect(refusal(chosen, choose(path))).toBe("locked");
  });

  it("une branche fermée n'a aucun ordre possible ; celle du souffle reste ouverte", () => {
    for (const path of SENSE) {
      const before = ready();
      for (const other of SENSE) {
        expect(refusal(before, { type: "trainTroop", troop: troopOf(other), count: 1 })).toBe(
          "locked",
        );
        expect(troopShown(before, troopOf(other))).toBe(false);
      }
      const chosen = run(before, choose(path));
      const mine = troopOf(path);
      expect(troopShown(chosen, mine)).toBe(true);
      expect(run(chosen, { type: "trainTroop", troop: mine, count: 2 }).training).not.toBeNull();
      for (const other of SENSE.filter((entry) => entry !== path).map(troopOf)) {
        expect(refusal(chosen, { type: "trainTroop", troop: other, count: 1 })).toBe("pathClosed");
        expect(troopShown(chosen, other)).toBe(false);
      }
      expect(troopShown(chosen, "metopus")).toBe(true);
    }
  });
});

describe("ce que change chaque branche de la perception", () => {
  it("la Boussole raccourcit les trajets de 20 %", () => {
    const plain = ready();
    const compass = seeing("magnetosomes");
    // Les réductions de durée se multiplient (ADR 0145, 21/12/2026) : 20 % de ce qui reste.
    expect(modifierPercent(compass, "travelTime")).toBe(
      Math.max(
        BALANCE.modifierFloorPercent,
        compoundPercent([modifierPercent(plain, "travelTime"), -20]),
      ),
    );
    expect(travelMs(compass, 600_000)).toBeLessThan(travelMs(plain, 600_000));
    for (const path of ["ocellus", "pseudopods"] as const) {
      expect(modifierPercent(seeing(path), "travelTime")).toBe(
        modifierPercent(plain, "travelTime"),
      );
    }
  });

  it("l'Englobeuse porte 25 % de butin en plus, et rapporte 15 % de protéines de chasse en plus", () => {
    const plain = ready();
    const engulfer = seeing("pseudopods");
    expect(modifierPercent(engulfer, "carry")).toBe(modifierPercent(plain, "carry") + 25);
    expect(modifierPercent(engulfer, "huntProteins")).toBe(
      modifierPercent(plain, "huntProteins") + 15,
    );
  });

  it("l'Œil défend 15 % mieux", () => {
    const plain = ready();
    expect(modifierPercent(seeing("ocellus"), "defense")).toBe(
      modifierPercent(plain, "defense") + 15,
    );
    for (const path of ["magnetosomes", "pseudopods"] as const) {
      expect(modifierPercent(seeing(path), "defense")).toBe(modifierPercent(plain, "defense"));
    }
  });

  it("aucune branche de la perception ne protège de l'anoxie", () => {
    for (const path of SENSE) {
      expect(anoxiaProof(seeing(path, ready(9, "photosynthesis")))).toBe(false);
      expect(anoxiaProof(seeing(path, ready(9, "fermentation")))).toBe(true);
    }
  });
});

describe("l'Œil espionne deux niveaux plus haut", () => {
  it("son niveau d'espion : ses Récepteurs, plus deux ; rien sans Récepteurs", () => {
    expect(spyPower(ready())).toBe(3);
    expect(pathSpyLevels(seeing("ocellus"))).toBe(2);
    expect(spyPower(seeing("ocellus"))).toBe(5);
    for (const path of ["magnetosomes", "pseudopods"] as const) {
      expect(spyPower(seeing(path))).toBe(3);
    }
    const blind = seeing("ocellus");
    expect(spyPower({ ...blind, organelles: { ...blind.organelles, receptor: 0 } })).toBe(0);
  });

  it("il voit un organisme que ses seuls Récepteurs ne verraient pas, et en voit plus", () => {
    const probe = ready();
    const rival = nearRivals(probe).find((entry) => !entry.human && !isAlly(probe, entry));
    if (rival === undefined) throw new Error("organisme voisin attendu");
    const guard = rivalReceptors(rival, 27);
    expect(guard).toBeGreaterThan(1);
    const level = (state: PlayerState): PlayerState => ({
      ...state,
      organelles: { ...state.organelles, receptor: guard - 1 },
    });
    const without = spyOn(level(ready()), rival, 27);
    if ("error" in without) throw new Error(without.error);
    expect(without.events.map((event) => event.type)).toEqual(["rivalSpyFailed"]);
    const eye = spyOn(level(seeing("ocellus")), rival, 27);
    if ("error" in eye) throw new Error(eye.error);
    expect(eye.events).toEqual([
      {
        type: "rivalSpied",
        at: NOW,
        rival: rival.id,
        level: guard + 1,
        seen: rivalSeen(level(seeing("ocellus")), rival, guard + 1),
      },
    ]);
    expect(spiedLevel(eye.state, rival.id)).toBe(guard + 1);
  });

  it("entre humains : il voit plus haut, et déjoue de même les espions d'en face", () => {
    const flag = (index: number) => BANNER_IDS[index] ?? "mer";
    const withFlag = (state: PlayerState, index: number): PlayerState =>
      state.alliance === null
        ? state
        : { ...state, alliance: { ...state.alliance, banner: flag(index) } };
    const alone = withFlag(ready(), 0);
    const near = oceanRivals(alone)[0];
    if (near === undefined) throw new Error("voisin attendu");
    const other = withFlag(ready(9, "photosynthesis", Number(near.id.slice(2)), 8), 1);
    const receptors = (state: PlayerState, receptor: number): PlayerState => ({
      ...state,
      organelles: { ...state.organelles, receptor },
    });
    const order = { type: "spyRival" as const, rival: `o:${String(other.slot)}` };
    /** Ce que l'espion apprend : le niveau de son rapport, ou `null` si la sonde est perdue. */
    const spy = (a: PlayerState, d: PlayerState): number | null => {
      const shared = withCrowd(a, { cards: [humanCard(d)] });
      const result = applyOrder(shared, order, NOW, { opponent: d });
      if (!result.ok) throw new Error(result.error);
      return result.state.intel[order.rival]?.level ?? null;
    };
    // Des Récepteurs 5 contre 6 : la sonde est perdue ; avec l'Œil, l'espion voit au niveau 7.
    expect(spy(receptors(alone, 5), receptors(other, 6))).toBeNull();
    expect(spy(receptors(seeing("ocellus", alone), 5), receptors(other, 6))).toBe(7);
    // Un Œil en face, aux Récepteurs 6, le déjoue (8 contre 7).
    expect(
      spy(receptors(seeing("ocellus", alone), 5), receptors(seeing("ocellus", other), 6)),
    ).toBeNull();
  });
});

describe("l'Œil voit venir les attaques plus tôt", () => {
  it("30 minutes avant au lieu de 10", () => {
    expect(warningMinutes(ready())).toBe(BALANCE.rivals.incoming.warningMinutes);
    expect(warningMinutes(seeing("ocellus"))).toBe(30);
    const soon = (state: PlayerState, minutes: number): PlayerState => ({
      ...state,
      nextRaidAt: NOW + minutes * MINUTE,
      nightStart: null,
    });
    expect(attackWarning(soon(ready(), 25))).toBeNull();
    expect(attackWarning(soon(seeing("ocellus"), 25))).toBe(NOW + 25 * MINUTE);
    expect(attackWarning(soon(seeing("magnetosomes"), 25))).toBeNull();
    expect(attackWarning(soon(seeing("ocellus"), 31))).toBeNull();
    expect(attackWarning(soon(ready(), 5))).toBe(NOW + 5 * MINUTE);
  });
});

describe("l'Œil prévient plus tôt, il ne bloque pas plus longtemps (ADR 0069, pas de malus)", () => {
  /** Une case libre de sa zone, à quelques cases de la cellule. */
  function freeCell(state: PlayerState): { x: number; y: number } {
    const home = playerCell(state);
    for (let turn = 0; turn < 360; turn += 5) {
      const angle = (turn * Math.PI) / 180;
      const cell = {
        x: home.x + Math.round(Math.cos(angle) * 12),
        y: home.y + Math.round(Math.sin(angle) * 12),
      };
      if (cellFree(state, cell, state.now)) return cell;
    }
    throw new Error("aucune case libre trouvée");
  }
  const attackIn = (state: PlayerState, minutes: number): PlayerState => ({
    ...state,
    nextRaidAt: NOW + minutes * MINUTE,
    nightStart: null,
    shieldUntil: 0,
  });

  it("Œil : déplacement permis 25 minutes avant l'attaque, alerte visible", () => {
    const eye = attackIn(seeing("ocellus"), 25);
    expect(attackWarning(eye)).toBe(NOW + 25 * MINUTE);
    expect(moveBlocked(eye, freeCell(eye), false)).toBeNull();
  });

  it("la fenêtre de blocage reste celle de tous, avec ou sans Œil", () => {
    const lead = BALANCE.rivals.incoming.warningMinutes;
    for (const path of [null, ...SENSE]) {
      const close = attackIn(seeing(path), lead - 1);
      expect(moveBlocked(close, freeCell(close), false)).toBe("underAttack");
      const later = attackIn(seeing(path), lead + 1);
      expect(moveBlocked(later, freeCell(later), false)).toBeNull();
    }
  });
});

describe("la Boussole raccourcit aussi les chasses de proies", () => {
  const prey = visiblePrey(27, 4);
  const WINDOW = BALANCE.hunt.strikeWindowSeconds * 1000;
  const base = (band: number): number => (BALANCE.hunt.bands[band]?.seconds ?? 0) * 1000;

  it("l'aller et le retour 20 % plus courts, la fenêtre du combat inchangée", () => {
    expect(prey.length).toBeGreaterThan(0);
    const compass = seeing("magnetosomes");
    for (const target of prey) {
      expect(preyOffer(target, compass).durationMs).toBe(
        Math.floor((base(target.band) * 80) / 100) + WINDOW,
      );
    }
    // L'ordre de chasse part avec cette durée.
    const target = prey[0];
    if (target === undefined) throw new Error("aucune proie");
    const troop = BALANCE.paths.branches.magnetosomes.troop;
    const armed = { ...compass, troops: { ...compass.troops, [troop]: 3 } };
    const party = { ...partyOf(), [troop]: 3 };
    const hunting = run(armed, { type: "sendHunt", prey: target.id, party });
    expect(firstSortie(hunting, "hunt")?.returnsAt).toBe(
      NOW + preyOffer(target, compass).durationMs,
    );
  });

  it("sans branche, avec ou sans Flagelle : la même durée qu'avant les 27 chemins", () => {
    const plain = seeing(null);
    const flagellum = { ...plain, mutations: [...plain.mutations, "flagellum" as const] };
    // Le Flagelle raccourcit bien les trajets… mais pas les chasses de proies.
    expect(travelMs(flagellum, 600_000)).toBeLessThan(travelMs(plain, 600_000));
    for (const target of prey) {
      const before = base(target.band) + WINDOW;
      expect(preyOffer(target).durationMs).toBe(before);
      expect(preyOffer(target, plain).durationMs).toBe(before);
      expect(preyOffer(target, flagellum).durationMs).toBe(before);
      expect(preyOffer(target, seeing("ocellus")).durationMs).toBe(before);
      expect(preyOffer(target, seeing("pseudopods")).durationMs).toBe(before);
    }
  });
});
