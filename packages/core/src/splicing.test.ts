import {
  BALANCE,
  ORDER_HOMES,
  RESOURCE_IDS,
  SEASON_DAYS,
  TROOP_IDS,
  TROOP_NEXT,
  UNDO,
} from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  APEX_ORGANELLES,
  MICRO,
  ZONE_COUNT,
  advance,
  aliveParty,
  apexNeeds,
  applyOrder,
  birthUpkeep,
  defensePower,
  intelOf,
  lockedIn,
  maxSpliced,
  maxTrainable,
  nucleusNeeds,
  organelleGains,
  orderMissing,
  partyOf,
  rankNeeds,
  rotationRow,
  spliceNext,
  spliceOffer,
  spliceSchedule,
  spliceTop,
  totalPower,
  trainMs,
  trainingCost,
  troopsOwned,
  upkeepRate,
  visiblePrey,
} from "./index";
import type { PlayerState, Report } from "./index";
import { starve } from "./births";
import { spliceCost } from "./splicing";
import { CANCEL, START, played, refusal, splice, splicer } from "./splicing.fixture";

const MINUTE = 60_000;
const ASKED = Array.from({ length: 19 }, (_, index) => index + 2).find((rank) =>
  rotationRow(rank).includes("spliceosome"),
);
const BELOW = (ASKED ?? Number.NaN) - 1;
const TO_T2 = { type: "transformTroop", troop: "hunter", into: "toxic", count: 10 } as const;
const BUILD = { type: "build", organelle: "spliceosome" } as const;
const before = (change: Partial<PlayerState> = {}): PlayerState => {
  const state = splicer();
  const organelles = { ...state.organelles, spliceosome: 0 };
  return { ...state, organelles, troopRank: 1, ...change };
};

describe("le Spliceosome s'ouvre après la première recherche (ADR 0197)", () => {
  it("avant, il n'existe nulle part : ni bâti, ni demandé, ni nommé dans un refus (F-03)", () => {
    const state = before();
    expect(refusal(state, BUILD)).toBe("locked");
    const tried = applyOrder(state, TO_T2, state.now);
    expect(tried).toEqual({ ok: false, error: "locked" });
    expect(orderMissing(state, TO_T2)).toEqual([]);
    const nucleus = { ...state.organelles, nucleus: BELOW };
    expect(
      nucleusNeeds({ ...state, organelles: nucleus }).map((need) => need.organelle),
    ).not.toContain("spliceosome");
    expect(rankNeeds(state, 4).map((need) => need.organelle)).not.toContain("spliceosome");
    expect(apexNeeds(state).map((need) => need.organelle)).not.toContain("spliceosome");
  });

  it("la recherche finie, il se bâtit sans jour ni palier de plus, puis l'ordre le demande", () => {
    const state = before({ troopRank: 2, tier: BALANCE.organelles.reticulum.tier });
    expect(refusal(state, BUILD)).toBeNull();
    expect(applyOrder(state, TO_T2, state.now)).toEqual({
      ok: false,
      error: "needsOrganelle",
      missing: [{ organelle: "spliceosome", level: 1 }],
    });
    expect(ORDER_HOMES.transformTroop).toBe("spliceosome");
    const organelles = { ...state.organelles, nucleus: BELOW };
    expect(nucleusNeeds({ ...state, organelles })).toContainEqual({
      organelle: "spliceosome",
      level: BELOW,
    });
  });

  it("la recherche des T4 le demande au niveau 12, la sortie des eaux au niveau 20", () => {
    const state = splicer();
    expect(rankNeeds(state, 4)).toContainEqual({ organelle: "spliceosome", level: 12 });
    expect(APEX_ORGANELLES).toContain("spliceosome");
    const levels = Object.fromEntries(APEX_ORGANELLES.map((id) => [id, 20]));
    const almost = { ...state, organelles: { ...state.organelles, ...levels, spliceosome: 19 } };
    expect(apexNeeds(almost)).toEqual([{ organelle: "spliceosome", level: 20 }]);
  });

  it("sans la première recherche, la sortie des eaux le refuse encore sans le nommer (F-03)", () => {
    const levels = Object.fromEntries(APEX_ORGANELLES.map((id) => [id, 20]));
    const { apex } = BALANCE;
    const state = splicer({}, { tier: apex.tier, zone: ZONE_COUNT - 1, troopRank: 1 });
    const almost = { ...state, organelles: { ...state.organelles, ...levels, spliceosome: 0 } };
    expect(apexNeeds(almost)).toEqual([]);
    expect(applyOrder(almost, { type: "leaveWater" }, almost.now)).toEqual({
      ok: false,
      error: "needsOrganelle",
      missing: [],
    });
    expect(apexNeeds({ ...almost, troopRank: 2 })).toEqual([
      { organelle: "spliceosome", level: apex.allBuildingsLevel },
    ]);
  });
});

describe("ce que coûte et dure une transformation", () => {
  it("chaque étape : dix pour cent de moins que la troupe visée, trois fois sa naissance", () => {
    const state = splicer();
    const near = spliceOffer(state, "hunter", "toxic", 10);
    expect(near.cost).toEqual({ sugar: 810 * MICRO, bricks: 270 * MICRO, proteins: 36 * MICRO });
    expect(near.durationMs).toBe(10 * 3 * trainMs(state, "toxic"));
    const paid = trainingCost("toxic", 10);
    expect(near.cost.sugar).toBe((paid.sugar * 9) / 10);
  });

  it("« Lvl max » additionne le prix et le temps de chaque étape", () => {
    const state = splicer();
    expect(spliceNext(state, "hunter")).toBe("toxic");
    expect(spliceTop(state, "hunter")).toBe("rotifer");
    const far = spliceOffer(state, "hunter", "rotifer", 1);
    const steps = [
      spliceOffer(state, "hunter", "toxic", 1),
      spliceOffer(state, "toxic", "rotifer", 1),
    ];
    const total = (read: (offer: (typeof steps)[number]) => number): number =>
      steps.reduce((sum, offer) => sum + read(offer), 0);
    expect(far.cost).toEqual({
      sugar: total((offer) => offer.cost.sugar),
      bricks: total((offer) => offer.cost.bricks),
      proteins: total((offer) => offer.cost.proteins),
    });
    expect(far.cost).toEqual({
      sugar: 279 * MICRO,
      bricks: 108 * MICRO,
      proteins: 14.4 * MICRO,
    });
    expect(far.durationMs).toBe(total((offer) => offer.durationMs));
  });

  it("rien au-delà de ce qui est recherché, ni pour une troupe sans suite", () => {
    const state = splicer({}, { troopRank: 2 });
    expect(spliceTop(state, "hunter")).toBe("toxic");
    expect(spliceNext(state, "toxic")).toBeNull();
    expect(spliceTop({ ...state, troopRank: 5 }, "hunter")).toBe("eurypterid");
    expect(spliceTop({ ...state, troopRank: 5 }, "eurypterid")).toBeNull();
    expect(spliceNext({ ...state, troopRank: 5 }, "diatom")).toBeNull();
  });

  it("monter le bâtiment accélère, sans toucher aux naissances, et sa fiche le dit", () => {
    const state = splicer();
    const higher = { ...state, organelles: { ...state.organelles, spliceosome: 5 } };
    const [one, five] = [state, higher].map(
      (at) => spliceOffer(at, "hunter", "toxic", 1).durationMs,
    );
    expect(five).toBe((one ?? 0) / 2);
    expect(trainMs(higher, "toxic")).toBe(trainMs(state, "toxic"));
    expect(organelleGains(state, "spliceosome")).toEqual([
      { id: "transformSpeed", now: 0, next: 25 },
    ]);
  });

  it("« Max » s'arrête aux cellules libres, puis à la part des réserves des naissances", () => {
    const state = splicer({ hunter: 7 });
    expect(maxSpliced(state, "hunter", "toxic")).toBe(7);
    const many = splicer({ hunter: 5000 });
    const count = maxSpliced(many, "hunter", "toxic");
    expect(count).toBeGreaterThan(maxTrainable(many, "toxic"));
    const { cost } = spliceOffer(many, "hunter", "toxic", count + 1);
    const spent = (["sugar", "bricks", "proteins"] as const).some(
      (id) => cost[id] > (many.resources[id] * 90) / 100,
    );
    expect(spent).toBe(true);
    expect(maxSpliced(many, "hunter", "guardian")).toBe(0);
    const all = maxSpliced(many, "hunter", "toxic", 100);
    expect(all).toBeGreaterThan(count);
    expect(spliceOffer(many, "hunter", "toxic", all).refusal).toBeNull();
    expect(spliceOffer(many, "hunter", "toxic", all + 1).refusal).toBe("insufficient");
  });
});

describe("les refus disent ce qui manque", () => {
  it.each([
    ["une troupe d'une autre famille", { ...TO_T2, into: "guardian" }, "wrongTroop"],
    ["elle-même", { ...TO_T2, into: "hunter" }, "wrongTroop"],
    ["un niveau en dessous", { ...TO_T2, troop: "toxic", into: "hunter" }, "wrongTroop"],
    ["un niveau pas encore recherché", { ...TO_T2, into: "chaetognath" }, "needsOrganelle"],
    ["plus de cellules qu'à la maison", { ...TO_T2, count: 101 }, "noTroops"],
  ] as const)("%s", (_name, order, error) => {
    expect(refusal(splicer(), order)).toBe(error);
  });

  it("les bâtiments prêts mais la recherche à faire", () => {
    const state = splicer({ hunter: 100 }, { troopRank: 2 });
    const organelles = { ...state.organelles, nursery: 8, reticulum: 8, wall: 8, vacuole: 8 };
    expect(refusal({ ...state, organelles }, { ...TO_T2, into: "rotifer" })).toBe("needsResearch");
  });

  it("pas assez de ressources, et la file pleine", () => {
    const poor = splicer({ hunter: 10 }, { resources: { sugar: 0, bricks: 0, proteins: 0 } });
    expect(refusal(poor, TO_T2)).toBe("insufficient");
    let state = splicer({ hunter: 100 });
    for (let lot = 0; lot <= BALANCE.splicing.queueSize; lot++) {
      state = splice(state, "hunter", "toxic", 1);
    }
    expect(refusal(state, TO_T2)).toBe("busy");
    expect(state.splicing?.lots).toHaveLength(6);
  });

  it("un refus ne prend rien", () => {
    const state = splicer();
    applyOrder(state, { ...TO_T2, count: 101 }, state.now);
    expect(state.troops.hunter).toBe(100);
    expect(state.splicing).toBeNull();
  });
});

describe("enfermées, elles ne partent pas et ne défendent pas", () => {
  const free = splicer({ hunter: 100 });
  const locked = splice(free, "hunter", "toxic", 100);
  const party = partyOf({ hunter: 1 });

  it("aucun départ ne les emmène", () => {
    const prey = visiblePrey(free.worldSeed, free.slot)[0];
    if (prey === undefined) throw new Error("une proie est attendue");
    const hunt = { type: "sendHunt", prey: prey.id, party } as const;
    expect(refusal(free, hunt)).toBeNull();
    expect(refusal(locked, hunt)).toBe("noTroops");
    expect(locked.troops.hunter).toBe(0);
    expect(locked.troops.toxic).toBe(0);
  });

  it("la défense ne les compte pas, l'espion ne les montre pas", () => {
    expect(defensePower(locked)).toBeLessThan(defensePower(free));
    const none = { ...free, troops: partyOf() };
    expect(defensePower(locked)).toBe(defensePower(none));
    expect(intelOf(locked, 9, START)).toMatchObject({ troopsLow: 0, troopsHigh: 0 });
  });

  it("elles comptent dans la puissance et mangent, comme avant de partir", () => {
    expect(totalPower(locked)).toBe(totalPower(free));
    expect(upkeepRate(locked)).toBe(upkeepRate(free));
    expect(troopsOwned(locked)).toBe(100);
    expect(aliveParty(locked).hunter).toBe(100);
    expect(lockedIn(locked, "hunter")).toBe(100);
  });

  it("l'offre annonce ce que l'armée mangera ; une naissance compte aussi celles qui attendent", () => {
    const { upkeep } = spliceOffer(free, "hunter", "toxic", 100);
    expect(birthUpkeep(locked, null, 0)).toEqual(upkeep);
    const grown = { ...free, troops: partyOf({ toxic: 100 }) };
    expect(upkeep.perHour).toBe(upkeepRate(grown) * 3_600_000);
  });
});

describe("la file du Spliceosome avance seule", () => {
  it("à vingt cellules ou moins, une par une, à son heure ; l'ancienne disparaît", () => {
    const state = splice(splicer({ hunter: 12 }), "hunter", "toxic", 10);
    const each = 3 * trainMs(state, "toxic");
    expect(advance(state, START + each - 1).state.troops).toMatchObject({ hunter: 2, toxic: 0 });
    const one = advance(state, START + each);
    expect(one.state.troops).toMatchObject({ hunter: 2, toxic: 1 });
    expect(one.events).toContainEqual({
      type: "troopSpliced",
      at: START + each,
      troop: "hunter",
      into: "toxic",
      count: 1,
    });
    const done = advance(state, START + 10 * each).state;
    expect(done.troops).toMatchObject({ hunter: 2, toxic: 10 });
    expect(done.splicing).toBeNull();
  });

  it("un gros lot sort en vingt groupes, et finit à la même heure", () => {
    const state = splice(splicer({ hunter: 90 }), "hunter", "toxic", 90);
    const each = 3 * trainMs(state, "toxic");
    expect(advance(state, START + 5 * each - 1).state.troops.toxic).toBe(0);
    expect(advance(state, START + 5 * each).state.troops.toxic).toBe(5);
    expect(spliceSchedule(state)[0]?.endsAt).toBe(START + 90 * each);
    const { state: done, events } = advance(state, START + 90 * each);
    expect(done.troops.toxic).toBe(90);
    expect(done.splicing).toBeNull();
    expect(events.filter((event) => event.type === "troopSpliced")).toHaveLength(18);
  });

  it("les lots se suivent, et le Centrosome travaille en même temps", () => {
    let state = splicer({ hunter: 4, armored: 4 });
    state = splice(splice(state, "hunter", "toxic", 2), "armored", "guardian", 2);
    state = played(applyOrder(state, { type: "trainTroop", troop: "swift", count: 5 }, START));
    const [first, second] = spliceSchedule(state);
    expect(second?.endsAt).toBeGreaterThan(first?.endsAt ?? 0);
    const birth = advance(state, START + 5 * trainMs(state, "swift")).state;
    expect(birth.troops.swift).toBe(5);
    expect(birth.splicing?.lots).toHaveLength(2);
    expect(advance(state, (second?.endsAt ?? 0) - 1).state.troops.guardian).toBe(1);
    const done = advance(state, second?.endsAt ?? 0).state;
    expect(done.troops).toMatchObject({ hunter: 2, toxic: 2, armored: 2, guardian: 2, swift: 5 });
  });

  it("une transformation n'est pas une naissance : la quête des naissances ne bouge pas", () => {
    const quest = { id: "trainCells", target: 50, progress: 0, challenge: false, claimed: false };
    const base = splice(splicer(), "hunter", "toxic", 3);
    const day = base.quests?.day ?? 0;
    const state = { ...base, quests: { day, items: [quest] } } as PlayerState;
    const after = advance(state, START + 3 * 3 * trainMs(state, "toxic")).state;
    expect(after.troops.toxic).toBe(3);
    expect(after.quests?.items[0]?.progress).toBe(0);
  });

  it("à la fermeture de la saison, celles qui attendent restent des anciennes, bien vivantes", () => {
    const state = splice(splicer(), "hunter", "toxic", 100);
    const slow = { ...state, splicing: state.splicing && { ...state.splicing, nextAt: 9e12 } };
    const end = advance(slow, START + SEASON_DAYS * 86_400_000).state;
    expect(aliveParty(end).hunter).toBe(100);
  });
});

describe("« Annuler » tout du long", () => {
  const start = splicer({ hunter: 100 });
  const sent = splice(start, "hunter", "toxic", 20);
  const { cost } = spliceOffer(start, "hunter", "toxic", 20);
  const at = (state: PlayerState, now: number): PlayerState => advance(state, now).state;
  const back = (state: PlayerState): number =>
    played(applyOrder(state, CANCEL, state.now)).resources.proteins - state.resources.proteins;

  it("la première minute, tout est rendu", () => {
    const undone = played(applyOrder(sent, CANCEL, START));
    expect(undone.resources).toEqual(start.resources);
    expect(undone.troops).toEqual(start.troops);
    expect(undone.splicing).toBeNull();
    expect(back(at(sent, START + UNDO.seconds * 1000))).toBe(cost.proteins);
  });

  it("ensuite, les troupes ressortent et la moitié du prix de celles qui restent est rendue", () => {
    expect(back(at(sent, START + UNDO.seconds * 1000 + 1))).toBe(cost.proteins / 2);
    const each = 3 * trainMs(sent, "toxic");
    const later = at(sent, START + 5 * each);
    expect(back(later)).toBe((cost.proteins * 15) / 20 / 2);
    expect(played(applyOrder(later, CANCEL, later.now)).troops).toMatchObject({
      hunter: 95,
      toxic: 5,
    });
    expect(spliceSchedule(later)[0]).toMatchObject({ count: 20, remaining: 15 });
    expect(spliceSchedule(later)[0]?.refund.proteins).toBe((cost.proteins * 15) / 40);
  });

  it("le dernier lot d'abord, le premier garde son heure ; puis plus rien à annuler", () => {
    const two = splice(sent, "hunter", "rotifer", 5);
    const one = played(applyOrder(two, CANCEL, START));
    expect(one.splicing).toEqual(sent.splicing);
    const none = played(applyOrder(one, CANCEL, START));
    expect(refusal(none, CANCEL)).toBe("nothingToUndo");
  });

  it("il n'entame pas la minute d'une naissance ou d'un chantier, et n'en perd pas la sienne", () => {
    const born = played(applyOrder(sent, { type: "trainTroop", troop: "swift", count: 2 }, START));
    const undone = played(applyOrder(born, CANCEL, START));
    expect(undone.training).not.toBeNull();
    expect(refusal(undone, { type: "undoStart", target: "training" })).toBeNull();
  });

  it("passé la minute, s'abriter puis annuler coûte plus que refaire naître les mêmes cellules", () => {
    for (const troop of TROOP_IDS) {
      const into = TROOP_NEXT[troop];
      if (into === undefined) continue;
      const price = spliceCost(troop, into, 100);
      const again = trainingCost(troop, 100);
      const lost = 100 - BALANCE.splicing.refundPercent;
      for (const id of RESOURCE_IDS) {
        expect((price[id] * lost) / 100, `${troop} ${id}`).toBeGreaterThanOrEqual(again[id]);
      }
    }
  });

  it("une attaque subie depuis l'envoi ferme le tout rendu : l'abri n'est pas gratuit", () => {
    const report = {
      kind: "defense",
      at: START + 10_000,
      won: false,
      who: "r1",
      sugar: 0,
      bricks: 0,
      proteins: 0,
      troops: 0,
    } as unknown as Report;
    const struck = { ...at(sent, START + 20_000), reports: [report] };
    expect(back(struck)).toBe(cost.proteins / 2);
    const older = { ...struck, reports: [{ ...report, at: START - 1 }] };
    expect(back(older)).toBe(cost.proteins);
  });
});

describe("la famine", () => {
  const hungry = (free: number, locked: number): PlayerState => {
    const state = splicer({ hunter: free + locked });
    const sent = splice(state, "hunter", "toxic", locked);
    const organelles = { ...sent.organelles, mitochondrion: 0 };
    return { ...sent, organelles, resources: { ...sent.resources, sugar: 0 } };
  };

  it("les cellules libres d'abord, puis le dernier lot, à la moitié de son prix", () => {
    const state = hungry(3, 97);
    const { state: after, events } = starve(state, START);
    expect(events).toEqual([{ type: "troopsStarved", at: START, count: 10 }]);
    expect(after.troops.hunter).toBe(0);
    expect(lockedIn(after, "hunter")).toBe(90);
    const price = state.splicing?.lots[0]?.price.proteins ?? 0;
    expect(after.resources.proteins - state.resources.proteins).toBe((7 * price) / 2);
  });

  it("toutes enfermées, elles meurent aussi de faim : le bâtiment ne les met pas en sommeil", () => {
    const state = { ...hungry(0, 100), now: START };
    const after = advance(state, START + 30 * MINUTE);
    expect(after.events.some((event) => event.type === "troopsStarved")).toBe(true);
    expect(lockedIn(after.state, "hunter")).toBeLessThan(100);
  });

  it("le lot mort en entier disparaît, celui d'avant reste ; tout mort, la file se vide", () => {
    const full = splice(
      splice(splicer({ hunter: 10 }), "hunter", "toxic", 5),
      "hunter",
      "toxic",
      5,
    );
    const two = { ...full, organelles: { ...full.organelles, mitochondrion: 0 } };
    const dead = starve({ ...two, resources: { ...two.resources, sugar: 0 } }, START).state;
    expect(dead.splicing?.lots.map((lot) => lot.remaining)).toEqual([5, 4]);
    let state = two;
    while (state.splicing !== null) {
      state = starve({ ...state, resources: { ...state.resources, sugar: 0 } }, START).state;
    }
    expect(troopsOwned(state)).toBe(0);
  });
});
