import { TROOP_IDS } from "@o27/data";
import type { HeroId, Order, TroopId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createPlayer, marchLeads, marchViews, partyOf, partySize } from "./index";
import type { OrderErrorCode, PlayerState } from "./index";
import { applyOrder } from "./apply";
import { balancedParties, marchPlans, marchPool, newMarches } from "./marches";
import { troopRole } from "./troop-role";
import { ATTACKER, NOW, OTHER, OWNED, PREYS, led, ok, player } from "./sorties.fixture";

const THIRD: HeroId = "heros-tiktaalik";
const ARMY = partyOf({ hunter: 31, swift: 30, carrier: 30, armored: 40 });

const prey = (index: number): string => PREYS[index] ?? "";
const refusal = (state: PlayerState, order: Order): OrderErrorCode | null => {
  const result = applyOrder(state, order, state.now);
  return result.ok ? null : result.error;
};
const armed = (more: Partial<PlayerState> = {}): PlayerState => ({
  ...led(ATTACKER, OTHER),
  troops: ARMY,
  ...more,
});
const three = (): PlayerState => {
  const state = armed();
  const owned = { ...state.heroes.owned, [THIRD]: OWNED };
  return { ...state, heroes: { ...state.heroes, owned } };
};
const size = (party: Readonly<Record<TroopId, number>>): number => partySize(party);

describe("les rôles des cellules filles (ADR 0280)", () => {
  it("attaque, garde ou charge, selon la lignée", () => {
    const roles = { hunter: "strike", toxic: "strike", swift: "strike", conodont: "strike" };
    const others = { armored: "guard", trilobite: "guard", carrier: "carry", nautiloid: "carry" };
    for (const [troop, role] of Object.entries({ ...roles, ...others }))
      expect(troopRole(troop as TroopId), troop).toBe(role);
    for (const id of TROOP_IDS) expect(["strike", "guard", "carry"]).toContain(troopRole(id));
  });
});

describe("la marche équilibrée (ADR 0280)", () => {
  it("trois parts égales, chacune avec de l'attaque et de la charge ; la garde reste", () => {
    const parties = balancedParties(ARMY, 3);
    const sizes = parties.map(size);
    expect(sizes.reduce((a, b) => a + b, 0)).toBe(91);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
    for (const party of parties) {
      expect(party.armored).toBe(0);
      expect(party.carrier).toBe(10);
      expect(party.hunter + party.swift).toBeGreaterThanOrEqual(20);
    }
  });

  it("peu de troupes : une seule marche, avec tout le monde", () => {
    const few = partyOf({ hunter: 3, armored: 3, swift: 3 });
    expect(balancedParties(few, 3).map(size)).toEqual([9, 0, 0]);
    expect(balancedParties(partyOf({ hunter: 20 }), 3).map(size)).toEqual([10, 10, 0]);
    expect(balancedParties(partyOf(), 3).map(size)).toEqual([0, 0, 0]);
  });

  it("le héros d'attaque mène la première, les suivants les autres, le défenseur aucune", () => {
    expect(marchLeads(armed())).toEqual([ATTACKER, null, null]);
    expect(marchLeads(three())).toEqual([ATTACKER, THIRD, null]);
  });

  it("une marche partie laisse les autres prêtes, et ne repart pas deux fois", () => {
    const state = three();
    const [first] = marchViews(state);
    if (first === undefined) throw new Error("une marche attendue");
    const order = { type: "sendHunt", prey: prey(0), party: first.party, march: 0 } as const;
    const sent = ok(state, order);
    const views = marchViews(sent);
    expect(views.map((view) => view.status)).toEqual(["out", "ready", "ready"]);
    expect(views[0]).toMatchObject({ lead: ATTACKER, size: first.size });
    expect(views[1]?.lead).toBe(THIRD);
    expect(refusal(sent, { ...order, prey: prey(1) })).toBe("marchOut");
  });
});

describe("la marche personnalisée (ADR 0280)", () => {
  const plan = partyOf({ hunter: 20, carrier: 10 });
  const set = (march: number, hero: HeroId | null, party = plan): Order => ({
    ...{ type: "setMarch", march, hero, party },
  });

  it("d'abord la copie de l'équilibre, puis ce que le joueur règle, gardé au retour", () => {
    const state = three();
    const custom = ok(state, { type: "setMarchMode", mode: "custom" });
    expect(custom.marches.plans.map(({ party }) => size(party))).toEqual(
      marchViews(state).map((view) => view.size),
    );
    const mine = ok(custom, set(1, THIRD));
    const back = ok(mine, { type: "setMarchMode", mode: "balanced" });
    expect(back.marches.plans).toEqual(mine.marches.plans);
    expect(ok(back, { type: "setMarchMode", mode: "custom" }).marches).toEqual(mine.marches);
  });

  it("la marche part avec son héros, et la première garde le sien", () => {
    const state = ok(three(), set(1, THIRD));
    const sent = ok(state, { type: "sendHunt", prey: prey(0), party: plan, march: 1 });
    expect(sent.sorties[0]).toMatchObject({ leader: THIRD, march: 1 });
    expect(sent.heroes.offense).toBe(ATTACKER);
    expect(marchLeads(sent)[1]).toBeNull();
    const plain = ok(sent, { type: "sendHunt", prey: prey(1), party: partyOf({ swift: 9 }) });
    expect(plain.sorties[1]).toMatchObject({ leader: ATTACKER });
    expect(plain.sorties[1]).not.toHaveProperty("march");
  });

  it("un héros ne mène qu'une marche, et celui qui part quitte sa place", () => {
    const state = ok(three(), set(1, THIRD));
    expect(ok(state, set(2, THIRD)).marches.plans.map(({ hero }) => hero)).toEqual([
      ...[null, null, THIRD],
    ]);
    expect(ok(state, set(2, ATTACKER)).heroes.offense).toBeNull();
    const guard = ok(state, set(2, OTHER));
    expect(guard.heroes.defense).toBeNull();
    const placed = ok(state, { type: "assignHero", slot: "defense", hero: THIRD });
    expect(placed.marches.plans[1]?.hero).toBeNull();
    expect(ok(state, set(0, THIRD)).heroes.offense).toBe(THIRD);
  });

  it("des troupes manquent : elle part avec le reste et le compte se dit", () => {
    const state = ok(three(), set(0, ATTACKER, partyOf({ hunter: 30 })));
    const fewer = { ...state, troops: partyOf({ hunter: 12 }) };
    expect(marchViews(fewer)[0]).toMatchObject({ status: "short", size: 12, missing: 18 });
    const none = { ...state, troops: partyOf() };
    expect(marchViews(none)[0]).toMatchObject({ status: "empty", size: 0 });
  });

  it("les troupes parties comptent dans ce qu'on peut régler, celles placées jamais", () => {
    const state = three();
    const guarded = ok(state, { type: "placeGuards", party: partyOf({ hunter: 11 }) });
    const sent = ok(guarded, { type: "sendHunt", prey: prey(0), party: partyOf({ hunter: 5 }) });
    expect(marchPool(sent)).toEqual({ ...ARMY, hunter: 20 });
    expect(marchPlans(sent).every(({ party }) => party.armored === 0)).toBe(true);
  });

  it("un héros inconnu ou à la mauvaise place est refusé", () => {
    expect(refusal(armed(), set(1, THIRD))).toBe("noHero");
    const limule = led(null);
    const owned = { "heros-limule": OWNED } as const;
    const state = { ...limule, heroes: { ...limule.heroes, owned } };
    const answer = refusal(state, set(1, "heros-limule"));
    expect([null, "wrongSlot"]).toContain(answer);
  });

  it("une partie neuve est équilibrée, sans rien régler", () => {
    expect(player().marches).toEqual(newMarches());
    const young = createPlayer(7, NOW, NOW);
    expect(refusal(young, { type: "setMarchMode", mode: "custom" })).toBe("locked");
  });
});
