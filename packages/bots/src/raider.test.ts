import {
  advance,
  createPlayer,
  crisisOf,
  DAY_MS,
  foePower,
  MICRO,
  partyOf,
  partyPower,
  partySize,
  playerAnoxia,
  playerTroubles,
  productionRate,
  raidOffer,
  reachableRivals,
  seasonDay,
  troopShown,
  winChance,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { BALANCE } from "@o27/data";
import {
  bestRaid,
  leanSugarRate,
  lossCost,
  MARGIN_PERCENT,
  portersMissing,
  raidParty,
  raidTarget,
  SURE_PERCENT,
  trainChoice,
  UPKEEP_PERCENT,
  upkeepBudget,
} from "./raider";

const SEASON = 1_800_000_000_000;
const T0 = SEASON + DAY_MS + 3_600_000;

/** Un joueur du palier 5 avec ce nombre de chasseuses à la maison. */
function raider(hunters: number): PlayerState {
  const base = createPlayer(7, SEASON, T0, { worldSeed: 27, slot: 4 });
  return advance(
    {
      ...base,
      tier: 5,
      organelles: { ...base.organelles, mitochondrion: 1, vacuole: 5, nursery: 3 },
      resources: { sugar: 400 * MICRO, bricks: 200 * MICRO, proteins: 10 * MICRO },
      troops: { ...partyOf(), hunter: hunters },
    },
    T0,
  ).state;
}

describe("le rival que le robot choisit de piller", () => {
  it("sans armée, il n'attaque personne", () => {
    expect(raidTarget(raider(0), T0, new Set())).toBeNull();
  });

  it("avec une armée, il vise le meilleur gain, estimé sans connaître le caractère", () => {
    const state = raider(5_000);
    const chosen = raidTarget(state, T0, new Set())?.id ?? null;
    expect(chosen).not.toBeNull();
    const estimate = (id: string | null): number => {
      const rival = reachableRivals(state).find((entry) => entry.id === id);
      if (rival === undefined) throw new Error("rival attendu");
      const offer = raidOffer(state, { ...rival, character: "opportunist" }, T0);
      const guard = foePower(state, offer.guard);
      const loot = offer.sugar + 2 * offer.bricks + 4 * offer.proteins;
      return loot - lossCost(raidParty(state, rival.kind, guard, loot), rival.kind, guard);
    };
    // Le gain : le butin moins les cellules que le combat lui coûtera (ADR 0080).
    expect(estimate(chosen)).toBeGreaterThan(0);
    for (const rival of reachableRivals(state)) {
      if (
        winChance(
          state.troops,
          rival.kind,
          foePower(state, raidOffer(state, { ...rival, character: "opportunist" }, T0).guard),
        ) < SURE_PERCENT
      )
        continue;
      expect(estimate(chosen)).toBeGreaterThanOrEqual(estimate(rival.id));
    }
  });

  it("il ne retourne pas chez celui qui l'a battu", () => {
    const state = raider(5_000);
    const first = raidTarget(state, T0, new Set())?.id ?? null;
    if (first === null) throw new Error("une cible attendue");
    expect(raidTarget(state, T0, new Set([first]))?.id).not.toBe(first);
  });

  it("il n'envoie que la force et la place qu'il faut : le reste garde la maison", () => {
    const state = raider(5_000);
    const plan = raidTarget(state, T0, new Set());
    if (plan === null) throw new Error("une cible attendue");
    const rival = reachableRivals(state).find((entry) => entry.id === plan.id);
    if (rival === undefined) throw new Error("rival attendu");
    const offer = raidOffer(state, { ...rival, character: "opportunist" }, T0);
    expect(partyPower(plan.party, rival.kind)).toBeGreaterThanOrEqual(
      (offer.guard * MARGIN_PERCENT) / 100,
    );
    expect(partySize(plan.party)).toBeLessThan(5_000);
    const carry =
      partySize(plan.party) * BALANCE.troops.hunter.carry * BALANCE.rivals.raid.carryPerCell;
    expect(carry).toBeGreaterThanOrEqual(offer.sugar + 2 * offer.bricks + 4 * offer.proteins);
  });

  it("pour porter, il prend ses Porteuses avant ses cellules chères (B-26)", () => {
    const base = raider(0);
    const state = { ...base, troops: { ...partyOf(), eurypterid: 20, carrier: 40 } };
    const eurypterid = partyPower(partyOf({ eurypterid: 1 }), "soft");
    // Juste de quoi battre la garde avec deux Euryptérides ; le reste de la charge, aux Porteuses.
    const party = raidParty(state, "soft", Math.floor(eurypterid * 1.5), 6_000);
    expect(party.eurypterid).toBeLessThanOrEqual(2);
    expect(party.carrier).toBeGreaterThan(0);
  });

  it("le grand pilleur fait naître les Porteuses qui lui manquent, pas plus", () => {
    const state = { ...raider(0), tier: 8 };
    const missing = portersMissing(state, T0);
    expect(missing).toBeGreaterThan(0);
    const enough = { ...state, troops: { ...state.troops, carrier: missing } };
    expect(portersMissing(enough, T0)).toBe(0);
  });

  it("seul le grand pilleur fait naître ses Porteuses, une fois ouvertes ; les autres, leur cellule", () => {
    // Étendues au présent, les Porteuses le faisaient mourir de faim (journal, 16/12/2026).
    const open = { ...raider(0), tier: 8, troopRank: 2 };
    expect(troopShown(open, "carrier")).toBe(true);
    const usual = { troop: "hunter", most: Infinity };
    expect(trainChoice(open, { raidsPerDay: 2 }, T0, "hunter")).toEqual(usual);
    expect(trainChoice(open, { raidsPerDay: 6 }, T0, "hunter")).toEqual({
      troop: "carrier",
      most: portersMissing(open, T0),
    });
    const closed = raider(0);
    expect(troopShown(closed, "carrier")).toBe(false);
    expect(trainChoice(closed, { raidsPerDay: 6 }, T0, "hunter")).toEqual(usual);
    // Assez de Porteuses : il revient à sa cellule habituelle.
    const enough = { ...open, troops: { ...open.troops, carrier: portersMissing(open, T0) } };
    expect(trainChoice(enough, { raidsPerDay: 6 }, T0, "hunter")).toEqual(usual);
  });

  it("une armée trop petite part tout entière", () => {
    const state = raider(3);
    expect(raidParty(state, "soft", 1_000, 1_000)).toEqual({ ...partyOf(), hunter: 3 });
  });

  it("il compte ses pertes : plus la garde est forte, plus le pillage lui coûte", () => {
    const party = { ...partyOf(), hunter: 100 };
    const power = partyPower(party, "soft");
    expect(lossCost(party, "soft", power / 10)).toBeLessThan(lossCost(party, "soft", power / 2));
    expect(lossCost(partyOf(), "soft", power)).toBe(0);
  });
});

describe("le choix avisé entre plusieurs cibles", () => {
  const plan = (id: string) => ({ id, party: { ...partyOf(), hunter: 10 } });

  it("il prend le meilleur gain, même quand une autre cible a un plus gros butin", () => {
    const rich = { plan: plan("riche"), loot: 1_000, cost: 900 };
    const fair = { plan: plan("rentable"), loot: 600, cost: 100 };
    expect(bestRaid([rich, fair])?.id).toBe("rentable");
    expect(bestRaid([fair, rich])?.id).toBe("rentable");
  });

  it("si aucune cible ne rapporte plus qu'elle ne coûte, il ne pille pas", () => {
    const costly = { plan: plan("chère"), loot: 300, cost: 400 };
    const even = { plan: plan("à égalité"), loot: 500, cost: 500 };
    expect(bestRaid([costly, even])).toBeNull();
    expect(bestRaid([])).toBeNull();
  });
});

describe("il nourrit son armée sur la production de ses mauvais jours", () => {
  const AIRLESS = 100 + BALANCE.events.anoxia.productionPercent;
  const HOUR_MS = 3_600_000;
  const seen = (tier: number, now: number): PlayerState => ({ ...raider(0), tier, now });
  const made = (state: PlayerState) => productionRate(state, "sugar");

  it("avant les événements de l'océan, il compte sur toute sa production", () => {
    const calm = seen(BALANCE.events.tier - 1, T0);
    expect(leanSugarRate(calm)).toBe(made(calm));
  });

  it("dès les événements, il prévoit la zone sans oxygène, et ne la compte pas deux fois", () => {
    const homes = Array.from({ length: 40 }, (_, slot) => ({
      ...seen(BALANCE.events.tier, T0),
      slot,
    }));
    const home = homes.find((state) =>
      playerTroubles(state).some((event) => event.kind === "anoxia" && event.startsAt > T0),
    );
    const event =
      home && playerTroubles(home).find((one) => one.kind === "anoxia" && one.startsAt > T0);
    if (home === undefined || event === undefined)
      throw new Error("une zone sans oxygène attendue");
    const calm = { ...home, now: event.startsAt - 1 };
    const airless = { ...home, now: event.startsAt };
    expect(playerAnoxia(calm)).toBeNull();
    expect(playerAnoxia(airless)).not.toBeNull();
    expect(leanSugarRate(calm)).toBe(Math.floor((made(calm) * AIRLESS) / 100));
    expect(leanSugarRate(airless)).toBe(made(airless));
    expect(leanSugarRate(airless)).toBe(leanSugarRate(calm));
  });

  const warned = (anoxia: boolean): PlayerState => {
    const starts = SEASON + (BALANCE.crisis.day - 1) * DAY_MS;
    const homes = Array.from({ length: 40 }, (_, slot) => ({
      ...seen(BALANCE.crisis.tier, starts - HOUR_MS),
      troops: partyOf({ chaetognath: 5000 }),
      slot,
    }));
    const home = homes.find((state) => (playerAnoxia(state) !== null) === anoxia);
    if (home === undefined) throw new Error("une place attendue");
    return home;
  };

  it("hors de la zone sans oxygène, il prévoit la pire de la zone et de la crise, pas les deux", () => {
    const calm = warned(false);
    expect(crisisOf(calm)?.phase).toBe("warning");
    expect(crisisOf(calm)?.percent).toBeLessThan(0);
    expect(leanSugarRate(calm)).toBe(Math.floor((made(calm) * AIRLESS) / 100));
  });

  it("déjà dans une zone sans oxygène, il y ajoute la crise annoncée", () => {
    const airless = warned(true);
    const crisis = crisisOf(airless)?.percent ?? 0;
    expect(crisis).toBeLessThan(0);
    expect(leanSugarRate(airless)).toBe(Math.floor((made(airless) * (100 + crisis)) / 100));
  });

  it("avec la Fermentation, il ne prévoit pas la zone sans oxygène", () => {
    const plain = seen(BALANCE.events.tier, T0);
    const proof: PlayerState = {
      ...plain,
      paths: { ...plain.paths, breath: { path: "fermentation", at: SEASON } },
    };
    expect(playerAnoxia(proof)).toBeNull();
    expect(leanSugarRate(plain)).toBeLessThan(made(plain));
    expect(leanSugarRate(proof)).toBe(made(proof));
  });

  it("jamais plus que 85 % de sa production, plus son butin", () => {
    const base = seen(BALANCE.events.tier, T0);
    const rich = (lootTaken: number): PlayerState => ({
      ...base,
      resources: { ...base.resources, sugar: 10 ** 15 },
      counters: { ...base.counters, lootTaken },
    });
    const usual = Math.floor((made(base) * UPKEEP_PERCENT) / 100);
    expect(upkeepBudget(rich(0))).toBe(usual);
    const days = seasonDay(base, base.now);
    expect(upkeepBudget(rich(days * 86_400_000))).toBe(usual + 1_000_000);
  });

  it("au-delà, il ne compte que sur la réserve qui tiendrait toute la zone sans oxygène", () => {
    const hungry = seen(BALANCE.events.tier, T0);
    const lean = leanSugarRate(hungry);
    const stocked = (sugar: number): PlayerState => ({
      ...hungry,
      resources: { ...hungry.resources, sugar },
    });
    const need = 5 * BALANCE.events.anoxia.hours * HOUR_MS;
    expect(upkeepBudget(stocked(0))).toBe(lean);
    expect(upkeepBudget(stocked(need))).toBe(lean + 5);
  });

  it("le butin et la réserve ne se comptent pas deux fois", () => {
    const state = seen(BALANCE.events.tier, T0);
    const looting = { ...state, counters: { ...state.counters, lootTaken: 1_000_000_000 } };
    const tank = Math.floor(state.resources.sugar / (BALANCE.events.anoxia.hours * HOUR_MS));
    expect(upkeepBudget(looting)).toBe(leanSugarRate(state) + tank);
  });
});
