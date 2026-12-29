import { MICRO, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { MAX_RELEASED_TIER } from "@o27/data";
import { describe, expect, it } from "vitest";
import { constructionIdle, constructionIdleKept, researchIdle, researchIdleKept } from "./idle";
import { addWaiting, idleCount, idleGesture, rubricsWaiting, tabsWaiting } from "./tabs";

const RICH = { sugar: 1e6 * MICRO, bricks: 1e6 * MICRO, proteins: 1e6 * MICRO } as const;

/** Un joueur au palier 1 (les emplacements de chantier ouverts), assez riche pour bâtir. */
function builder(): PlayerState {
  const base = createPlayer(1, 0, 1000);
  return { ...base, tier: 1, resources: { ...base.resources, ...RICH } };
}

describe("« rien ne tourne » (QV-02)", () => {
  it("le chantier est à l'arrêt quand un organite peut être construit et que rien ne se bâtit", () => {
    expect(constructionIdle(builder())).toBe(true);
  });

  it("rien à dire avant le palier des chantiers, pendant un chantier, ou sans de quoi payer", () => {
    expect(constructionIdle({ ...builder(), tier: 0 })).toBe(false);
    const poor = createPlayer(1, 0, 1000);
    expect(constructionIdle({ ...poor, tier: 1 })).toBe(false);
    const busy = builder();
    expect(
      constructionIdle({
        ...busy,
        construction: {
          organelle: "nucleus",
          toLevel: 1,
          endsAt: busy.now + 60_000,
          durationMs: 60_000,
          helped: false,
        },
      }),
    ).toBe(false);
  });

  it("l'évolution est à l'arrêt quand une évolution peut être lancée", () => {
    const base = builder();
    const lab = {
      ...base,
      tier: MAX_RELEASED_TIER,
      organelles: { ...base.organelles, nucleus: 5, plasmid: 5 },
    };
    expect(researchIdle(lab)).toBe(true);
    expect(researchIdle({ ...lab, tier: 0 })).toBe(false);
    // Sans de quoi payer, aucune évolution ne se lance : rien à signaler.
    const poor = createPlayer(1, 0, 1000);
    expect(researchIdle({ ...poor, tier: MAX_RELEASED_TIER })).toBe(false);
  });

  it("la pastille de la Cellule porte le chantier à l'arrêt, en garance", () => {
    const context = { tier: 1, inAlliance: false };
    expect(tabsWaiting({}, context, builder()).cell).toEqual({ count: 1, tone: "alert", idle: 1 });
    expect(tabsWaiting({}, context).cell).toBeUndefined();
  });
});

describe("la mesure de la pastille « rien ne tourne » (QV-02)", () => {
  it("compte les files à l'arrêt de tous les onglets", () => {
    expect(idleCount({})).toBe(0);
    expect(
      idleCount({
        cell: { count: 1, tone: "alert", idle: 1 },
        evolve: { count: 3, tone: "alert", idle: 1 },
        stories: { count: 2, tone: "alert" },
      }),
    ).toBe(2);
  });

  it("« vue » quand une pastille s'allume, « éteinte » quand elle s'en va", () => {
    expect(idleGesture(0, 1)).toEqual({ gesture: "queueIdleSeen", count: 1 });
    expect(idleGesture(0, 2)).toEqual({ gesture: "queueIdleSeen", count: 2 });
    expect(idleGesture(2, 1)).toEqual({ gesture: "queueIdleFix", count: 1 });
    expect(idleGesture(1, 1)).toBeNull();
  });

  it("additionner deux attentes garde le compte des files à l'arrêt", () => {
    const idle = { count: 1, tone: "alert" as const, idle: 1 };
    expect(addWaiting(idle, idle)).toEqual({ count: 2, tone: "alert", idle: 2 });
    expect(addWaiting(idle, { count: 2, tone: "reward" })).toEqual({
      count: 1,
      tone: "alert",
      idle: 1,
    });
    expect(addWaiting({ count: 2, tone: "reward" }, { count: 1, tone: "reward" })).toEqual({
      count: 3,
      tone: "reward",
    });
  });

  it("la rubrique de l'évolution s'allume quand une évolution pourrait être lancée", () => {
    const base = builder();
    const lab = {
      ...base,
      tier: MAX_RELEASED_TIER,
      organelles: { ...base.organelles, nucleus: 5, plasmid: 5 },
    };
    const calm = {
      mutationReady: false,
      chestsReady: 0,
      stockFresh: 0,
      attacked: false,
      newReports: 0,
      allianceToDo: 0,
    };
    expect(rubricsWaiting({ ...calm, state: lab }).cell).toEqual({
      count: 1,
      tone: "alert",
      idle: 1,
    });
    const poor = createPlayer(1, 0, 1000);
    expect(
      rubricsWaiting({ ...calm, state: { ...poor, tier: MAX_RELEASED_TIER } }).cell,
    ).toBeUndefined();
  });
});

describe("« rien ne tourne », demandé moins souvent (QV-02 bis)", () => {
  it("la réponse gardée dit la même chose que le moteur, et suit des réserves dépensées", () => {
    const rich = { ...builder(), now: 50_000 };
    const poor = { ...createPlayer(1, 0, 50_000), tier: 1 };
    expect(constructionIdleKept(rich)).toBe(constructionIdle(rich));
    expect(constructionIdleKept(poor)).toBe(constructionIdle(poor));
    const lab = {
      ...rich,
      tier: MAX_RELEASED_TIER,
      organelles: { ...rich.organelles, nucleus: 5, plasmid: 5 },
    };
    expect(researchIdleKept(lab)).toBe(researchIdle(lab));
    expect(researchIdleKept({ ...lab, resources: poor.resources })).toBe(false);
  });

  it("un chantier lancé dans la même seconde éteint la pastille tout de suite", () => {
    const rich = { ...builder(), now: 70_000 };
    expect(constructionIdleKept(rich)).toBe(true);
    const busy = {
      ...rich,
      now: 70_250,
      construction: {
        organelle: "nucleus" as const,
        toLevel: 1,
        endsAt: 130_000,
        durationMs: 60_000,
        helped: false,
      },
    };
    expect(constructionIdleKept(busy)).toBe(false);
    expect(constructionIdleKept(busy)).toBe(constructionIdle(busy));
  });
});
