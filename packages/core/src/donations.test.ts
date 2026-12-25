import { ALLIANCE_TECH_IDS, BALANCE, SEASON_DAYS } from "@o27/data";
import type { AllianceTechId, Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  allianceToday,
  allianceView,
  applyOrder,
  createPlayer,
  donationCost,
  donationPlan,
  donationsBackAt,
  donationsPerDay,
  givenToday,
  humanCard,
  recommendRefusal,
  serializeState,
  techThreshold,
  withCrowd,
} from "./index";
import type { PlayerState } from "./index";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 10 * DAY_MS + 3_600_000;
const RULES = BALANCE.alliance;
const TOP = techThreshold(RULES.tech.maxLevel);

function member(): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return advance(
    {
      ...base,
      tier: 9,
      resources: { sugar: 1e6 * MICRO, bricks: 1e6 * MICRO, proteins: 100 * MICRO },
      shieldUntil: 0,
      nextRaidAt: NOW + 30 * DAY_MS,
    },
    NOW,
  ).state;
}

function recommendedOf(state: PlayerState): AllianceTechId {
  const id = allianceView(state)?.recommended;
  if (id === null || id === undefined) throw new Error("recherche conseillée attendue");
  return id;
}

function plainOf(state: PlayerState): AllianceTechId {
  const id = ALLIANCE_TECH_IDS.find((tech) => tech !== recommendedOf(state));
  if (id === undefined) throw new Error("recherche attendue");
  return id;
}

function withPoints(state: PlayerState, tech: AllianceTechId, points: number): PlayerState {
  const view = allianceView(state);
  if (state.alliance === null || view === null) throw new Error("alliance attendue");
  return {
    ...state,
    alliance: { ...state.alliance, tech: { ...view.tech, [tech]: points }, syncedAt: state.now },
  };
}

function withStock(state: PlayerState, sugar: number, bricks: number): PlayerState {
  return {
    ...state,
    resources: { ...state.resources, sugar: sugar * MICRO, bricks: bricks * MICRO },
  };
}

function amongHumans(state: PlayerState, given: number): PlayerState {
  const banner = state.alliance?.banner ?? null;
  const other = createPlayer(8, SEASON, NOW, { worldSeed: 27, slot: 11 });
  return withCrowd(state, { cards: [{ ...humanCard(other), banner, given }] });
}

const researchGained = (before: PlayerState, after: PlayerState, tech: AllianceTechId): number =>
  (allianceView(after)?.tech[tech] ?? 0) - (allianceView(before)?.tech[tech] ?? 0);

function done(state: PlayerState, order: Order): PlayerState {
  const step = applyOrder(state, order, state.now);
  if (!step.ok) throw new Error(step.error);
  return step.state;
}

function oneByOne(state: PlayerState, tech: AllianceTechId, count: number): PlayerState {
  let after = state;
  for (let index = 0; index < count; index++) after = done(after, { type: "donate", tech });
  return after;
}

describe("donner plusieurs fois en un seul ordre", () => {
  it("vaut exactement les mêmes dons faits un par un", () => {
    const state = member();
    for (const tech of ALLIANCE_TECH_IDS) {
      const need = techThreshold(2) - 130;
      for (const from of [state, withPoints(state, tech, need)]) {
        for (const count of [1, 2, 7, RULES.donation.perDay]) {
          const once = done(from, { type: "donate", tech, count });
          expect(serializeState(once), `${tech} × ${String(count)}`).toBe(
            serializeState(oneByOne(from, tech, count)),
          );
        }
      }
    }
  });

  it("un site d'avant, qui ne dit pas combien, donne une fois", () => {
    const state = member();
    const tech = plainOf(state);
    expect(done(state, { type: "donate", tech })).toEqual(
      done(state, { type: "donate", tech, count: 1 }),
    );
  });

  it("raconte le lot en un seul événement, points compris", () => {
    const state = member();
    const step = applyOrder(state, { type: "donate", tech: plainOf(state), count: 5 }, state.now);
    if (!step.ok) throw new Error(step.error);
    expect(step.events.filter((event) => event.type === "allianceDonated")).toEqual([
      {
        type: "allianceDonated",
        at: NOW,
        tech: plainOf(state),
        points: 5 * RULES.donation.points,
      },
    ]);
  });

  it("tout ou rien : un seul don de trop, et rien n'est pris", () => {
    const state = member();
    const tech = plainOf(state);
    const refused = (from: PlayerState, count: number): string | null => {
      const step = applyOrder(from, { type: "donate", tech, count }, from.now);
      return step.ok ? null : step.error;
    };
    const most = donationsPerDay(state);
    expect(refused(state, most + 1)).toBe("donationsDone");
    expect(refused(oneByOne(state, tech, 3), most - 2)).toBe("donationsDone");
    expect(refused(withStock(state, 399, 1e6), 4)).toBe("insufficient");
    expect(refused(withStock(state, 400, 240), 4)).toBeNull();
    expect(refused(withPoints(state, tech, TOP - 100), 4)).toBe("maxLevel");
    expect(refused(withPoints(state, tech, TOP - 100), 3)).toBeNull();
  });
});

describe("ce qu'un lot de dons fera, avant de le donner", () => {
  it("dit combien de dons sont possibles, et ce que chacun ajoute", () => {
    const state = member();
    const tech = plainOf(state);
    const plan = donationPlan(state, tech);
    expect(plan.refusal).toBeNull();
    expect(plan.lots).toHaveLength(donationsPerDay(state));
    plan.lots.forEach((lot, index) => {
      expect(lot.credits).toBe((index + 1) * RULES.donation.points);
      expect(lot.research).toBe(lot.credits);
    });
    expect(donationPlan(withStock(state, 520, 1e6), tech).lots).toHaveLength(5);
    expect(donationPlan(withStock(state, 1e6, 179), tech).lots).toHaveLength(2);
  });

  it("tient compte de la recherche conseillée, qui change quand elle gagne un niveau", () => {
    const state = member();
    const tech = recommendedOf(state);
    const close = withPoints(state, tech, techThreshold(3) - 90);
    const plan = donationPlan(close, tech);
    expect(plan.lots.slice(0, 3).map((lot) => lot.credits)).toEqual([60, 120, 160]);
    for (const count of [1, 2, 3, 9]) {
      const after = done(close, { type: "donate", tech, count });
      const lot = plan.lots[count - 1];
      expect((after.alliance?.credits ?? 0) - (close.alliance?.credits ?? 0)).toBe(lot?.credits);
      expect(researchGained(close, after, tech)).toBe(lot?.research);
    }
  });

  it("avec les dons des autres humains, annonce ce que la recherche gagne vraiment", () => {
    for (const given of [130, 1000, 5000]) {
      const state = amongHumans(member(), given);
      for (const tech of ALLIANCE_TECH_IDS) {
        const { lots } = donationPlan(state, tech);
        for (const count of [1, 2, 5, 12, lots.length]) {
          const after = done(state, { type: "donate", tech, count });
          expect(lots[count - 1]?.research, `${tech} × ${String(count)}, ${String(given)}`).toBe(
            researchGained(state, after, tech),
          );
        }
      }
    }
  });

  it("dit ce que chaque lot coûte", () => {
    const state = member();
    const tech = plainOf(state);
    const { lots } = donationPlan(state, tech);
    for (const count of [1, 3, lots.length]) {
      const { resources } = done(state, { type: "donate", tech, count });
      expect(lots[count - 1]?.paid).toEqual({
        sugar: state.resources.sugar - resources.sugar,
        bricks: state.resources.bricks - resources.bricks,
        proteins: 0,
      });
    }
  });

  it("même refusé, dit ce qu'un don seul ferait", () => {
    const paid = donationCost();
    const base = member();
    const plain = plainOf(base);
    const near = withPoints(base, plain, TOP - 20);
    const spent = (state: PlayerState): PlayerState =>
      state.alliance === null
        ? state
        : {
            ...state,
            alliance: { ...state.alliance, donations: donationsPerDay(state), day: 11 },
          };
    for (const [refusal, stop] of [
      ["donationsDone", spent],
      ["insufficient", (state: PlayerState) => withStock(state, 99, 0)],
    ] as const) {
      expect(donationPlan(stop(near), plain)).toEqual({
        refusal,
        lots: [],
        single: { credits: 40, research: 20, paid },
      });
      for (const given of [0, 1000, 5000]) {
        const open = amongHumans(base, given);
        for (const tech of ALLIANCE_TECH_IDS) {
          const plan = donationPlan(stop(open), tech);
          const research = researchGained(open, done(open, { type: "donate", tech }), tech);
          expect(plan, `${tech}, ${String(given)}`).toMatchObject({
            refusal,
            single: { research },
          });
        }
      }
    }
  });

  it("au bord du maximum, la recherche ne prend que ce qui lui manque", () => {
    const state = member();
    const tech = plainOf(state);
    const plan = donationPlan(withPoints(state, tech, TOP - 50), tech);
    expect(plan.lots).toEqual([
      { credits: 40, research: 40, paid: { sugar: 100 * MICRO, bricks: 60 * MICRO, proteins: 0 } },
      { credits: 80, research: 50, paid: { sugar: 200 * MICRO, bricks: 120 * MICRO, proteins: 0 } },
    ]);
  });

  it("sans don possible, dit lequel des trois refus l'arrête", () => {
    const state = member();
    const tech = plainOf(state);
    const all = done(state, { type: "donate", tech, count: donationsPerDay(state) });
    expect(donationPlan(all, tech)).toMatchObject({ refusal: "donationsDone", lots: [] });
    expect(donationPlan(withStock(state, 99, 60), tech).refusal).toBe("insufficient");
    expect(donationPlan(withPoints(state, tech, TOP), tech).refusal).toBe("maxLevel");
    expect(donationPlan({ ...state, alliance: null }, tech).refusal).toBe("noAlliance");
  });
});

describe("ce que j'ai donné et gagné aujourd'hui", () => {
  it("compte les crédits des dons, jamais ceux de l'entraide", () => {
    const base = member();
    const tech = recommendedOf(base);
    const given = done(withPoints(base, tech, techThreshold(2)), {
      type: "donate",
      tech,
      count: 3,
    });
    expect(allianceToday(given)).toMatchObject({ donations: 3, donationCredits: 180 });
    const helped = done(given, { type: "helpAllies" });
    expect(helped.alliance?.credits).toBeGreaterThan(180);
    expect(allianceToday(helped).donationCredits).toBe(180);
    const { sugar, bricks } = donationCost();
    expect(givenToday(helped)).toEqual({ sugar: 3 * sugar, bricks: 3 * bricks, proteins: 0 });
  });

  it("repart de zéro le lendemain, et le premier don du jour ne reprend pas la veille", () => {
    const given = done(member(), { type: "donate", tech: "membrane", count: 4 });
    const tomorrow = advance(given, given.now + DAY_MS).state;
    expect(allianceToday(tomorrow)).toMatchObject({ donations: 0, donationCredits: 0 });
    expect(givenToday(tomorrow)).toEqual({ sugar: 0, bricks: 0, proteins: 0 });
    const tech = plainOf(tomorrow);
    expect(allianceToday(done(tomorrow, { type: "donate", tech })).donationCredits).toBe(40);
  });

  it("les dons reviennent à l'instant où le jour de saison change", () => {
    const state = withPoints(member(), "donations", TOP);
    const spent = done(state, {
      type: "donate",
      tech: plainOf(state),
      count: donationsPerDay(state),
    });
    const back = donationsBackAt(spent);
    if (back === null) throw new Error("retour attendu");
    expect(back).toBeGreaterThan(spent.now);
    expect(donationPlan(advance(spent, back - 1).state, "membrane").refusal).toBe("donationsDone");
    expect(donationPlan(advance(spent, back).state, "membrane").refusal).toBeNull();
  });

  it("le dernier jour, les dons ne reviennent plus", () => {
    const on = (day: number): PlayerState => ({
      ...member(),
      now: SEASON + (day - 1) * DAY_MS + 3_600_000,
    });
    expect(donationsBackAt(on(SEASON_DAYS - 1))).toBe(SEASON + (SEASON_DAYS - 1) * DAY_MS);
    expect(donationsBackAt(on(SEASON_DAYS))).toBeNull();
  });

  it("acheter ou changer de bannière n'efface pas ce qui a été gagné aujourd'hui", () => {
    const base = member();
    const state: PlayerState = {
      ...base,
      organelles: { ...base.organelles, junctions: 1 },
      alliance: base.alliance === null ? null : { ...base.alliance, credits: 5000 },
    };
    const given = done(state, { type: "donate", tech: plainOf(state), count: 2 });
    const bought = done(given, { type: "buyAlliance", item: "energy" });
    const banner = state.alliance?.banner === "aby" ? "krk" : "aby";
    const moved = done(bought, { type: "joinAlliance", banner });
    for (const after of [bought, moved]) {
      expect(allianceToday(after)).toMatchObject({ donations: 2, donationCredits: 80 });
    }
  });
});

describe("conseiller une recherche", () => {
  const officer = (state: PlayerState): PlayerState =>
    state.alliance === null
      ? state
      : { ...state, alliance: { ...state.alliance, points: RULES.officerPoints } };

  it("une recherche que les dons du banc ont portée au maximum ne se conseille plus", () => {
    const base = officer(member());
    const tech = recommendedOf(base);
    const near = withPoints(base, tech, TOP - 20);
    expect(recommendRefusal(near, tech)).toBeNull();
    const shared = amongHumans(near, 1000);
    expect(allianceView(shared)?.tech[tech]).toBe(TOP);
    expect(recommendRefusal(shared, tech)).toBe("maxLevel");
    const step = applyOrder(shared, { type: "recommend", tech }, shared.now);
    expect(step.ok ? null : step.error).toBe("maxLevel");
  });

  it("sans alliance ou sans être officier, le refus le dit", () => {
    const state = member();
    expect(recommendRefusal(state, "network")).toBe("notOfficer");
    expect(recommendRefusal({ ...state, alliance: null }, "network")).toBe("noAlliance");
  });
});
