import { TROOP_IDS } from "@o27/data";
import type { HeroId, Order, TroopId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createPlayer, marchLeads, partyOf, partySize } from "./index";
import type { OrderErrorCode, PlayerState } from "./index";
import { applyOrder } from "./apply";
import { balancedParties, marchPlans, marchPool, marchRoom, newMarches } from "./marches";
import { marchViews } from "./march-view";
import { troopRole } from "./troop-role";
import { ATTACKER, NOW, OTHER, OWNED, PREYS, led, ok, player } from "./sorties.fixture";

const THIRD: HeroId = "heros-tiktaalik";
const STRONG: HeroId = "heros-mosasaure";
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
    const parties = balancedParties(ARMY);
    const sizes = parties.map(size);
    expect(sizes.reduce((a, b) => a + b, 0)).toBe(91);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
    for (const party of parties) {
      expect(party.armored).toBe(0);
      expect(party.carrier).toBe(10);
      expect(party.hunter + party.swift).toBeGreaterThanOrEqual(20);
    }
  });

  it("toujours en trois, à une unité près : 10 tueuses font 4, 3 et 3", () => {
    const shared = (party: Partial<Record<TroopId, number>>): number[] =>
      balancedParties(partyOf(party)).map(size);
    expect(shared({ hunter: 10 })).toEqual([4, 3, 3]);
    expect(shared({ hunter: 2 })).toEqual([1, 1, 0]);
    expect(shared({ hunter: 20 })).toEqual([7, 7, 6]);
    expect(shared({ hunter: 4, carrier: 4, swift: 4 })).toEqual([4, 4, 4]);
    expect(shared({})).toEqual([0, 0, 0]);
  });

  it("la garde reste à la maison, sauf si une marche en était vide", () => {
    expect(balancedParties(partyOf({ hunter: 3, armored: 9 })).map(size)).toEqual([1, 1, 1]);
    expect(balancedParties(partyOf({ hunter: 2, armored: 9 })).map(size)).toEqual([4, 4, 3]);
    expect(balancedParties(partyOf({ armored: 9 })).map(size)).toEqual([3, 3, 3]);
  });

  it("trois héros et un défenseur : un par marche, sans doublon, le défenseur à part", () => {
    const state = armed();
    const strong = { ...OWNED, level: 30 };
    const owned = { ...state.heroes.owned, [THIRD]: OWNED, [STRONG]: strong };
    const full = { ...state, heroes: { ...state.heroes, owned } };
    expect(marchLeads(full)).toEqual([ATTACKER, STRONG, THIRD]);
  });

  it("le partage ne bouge pas quand une marche est en route", () => {
    const state = armed({ troops: partyOf({ hunter: 10 }) });
    const party = partyOf({ hunter: 4 });
    const sent = ok(state, { type: "sendHunt", prey: prey(0), party, march: 0 });
    expect(marchPlans(sent)).toEqual(marchPlans(state));
    expect(marchViews(sent).map((view) => view.size)).toEqual([4, 3, 3]);
    const all = ok(state, { type: "sendHunt", prey: prey(0), party: state.troops, march: 0 });
    expect(marchViews(all).map(({ size: n, missing }) => [n, missing])).toEqual([
      ...[
        [10, 0],
        [0, 3],
        [0, 3],
      ],
    ]);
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
  const plan = partyOf({ hunter: 10, carrier: 10 });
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
    const free = { ...back, heroes: { ...back.heroes, offense: null } };
    const again = ok(free, { type: "setMarchMode", mode: "custom" });
    expect(marchLeads(again)).toEqual([null, THIRD, null]);
  });

  it("en Équilibrée, régler une marche garde les deux autres marches enregistrées", () => {
    const mine = ok(
      ok(ok(three(), set(0, ATTACKER, partyOf({ hunter: 7 }))), set(1, THIRD)),
      set(2, null, partyOf({ swift: 3 })),
    );
    const back = ok(mine, { type: "setMarchMode", mode: "balanced" });
    const again = ok(back, set(1, null, partyOf({ hunter: 2 })));
    const [first, , last] = mine.marches.plans;
    expect(again.marches).toEqual({
      custom: true,
      plans: [first, { hero: null, party: partyOf({ hunter: 2 }) }, last],
    });
    expect(marchLeads(again)).toEqual([ATTACKER, null, null]);
    const taken = ok(back, set(2, THIRD, partyOf({ swift: 3 })));
    expect(marchLeads(taken)).toEqual([ATTACKER, null, THIRD]);
    expect(taken.marches.plans.map(({ party }) => size(party))).toEqual([7, 20, 3]);
    const led = ok(back, set(2, ATTACKER, partyOf({ swift: 3 })));
    expect(marchLeads(led)).toEqual([null, THIRD, ATTACKER]);
  });

  it("son cas : 10 tueuses, 8 ailleurs, la troisième n'en prend que 2", () => {
    const state = ok(
      { ...three(), troops: partyOf({ hunter: 10 }) },
      { type: "setMarchMode", mode: "custom" },
    );
    const hunters = (hunter: number) => partyOf({ hunter });
    expect(refusal(state, set(0, ATTACKER, hunters(5)))).toBe("noTroops");
    const emptied = ok(state, set(2, null, hunters(0)));
    const mine = ok(ok(emptied, set(0, ATTACKER, hunters(4))), set(1, THIRD, hunters(4)));
    expect(marchRoom(mine, 2).hunter).toBe(2);
    expect(refusal(mine, set(2, null, hunters(3)))).toBe("noTroops");
    expect(refusal(mine, set(2, null, hunters(10)))).toBe("noTroops");
    const last = ok(mine, set(2, null, hunters(2)));
    expect(last.marches.plans.map(({ party }) => party.hunter)).toEqual([4, 4, 2]);
    const walled = ok(mine, { type: "placeGuards", party: hunters(2) });
    expect(marchRoom(walled, 2).hunter).toBe(0);
    const back = ok(last, { type: "setMarchMode", mode: "balanced" });
    expect(marchPlans(back).map(({ party }) => party.hunter)).toEqual([4, 3, 3]);
    expect(marchPlans(back).map(({ hero }) => hero)).toEqual([null, THIRD, null]);
    expect(marchViews(back).map((view) => view.size)).toEqual([4, 3, 3]);
  });

  it("après des pertes, une marche enregistrée se règle encore, sans jamais grossir", () => {
    const state = ok(three(), set(0, ATTACKER, partyOf({ hunter: 11 })));
    const fewer = { ...state, troops: partyOf({ hunter: 6 }) };
    expect(ok(fewer, set(0, THIRD, partyOf({ hunter: 11 }))).heroes.offense).toBe(THIRD);
    expect(refusal(fewer, set(0, THIRD, partyOf({ hunter: 12 })))).toBe("noTroops");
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
    const state = ok(three(), set(0, ATTACKER, partyOf({ hunter: 11 })));
    const fewer = { ...state, troops: partyOf({ hunter: 5 }) };
    expect(marchViews(fewer)[0]).toMatchObject({ status: "short", size: 5, missing: 6 });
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
    const heroes = { ...limule.heroes, owned };
    const state = { ...limule, troops: ARMY, heroes };
    const answer = refusal(state, set(1, "heros-limule"));
    expect([null, "wrongSlot"]).toContain(answer);
  });

  it("une partie neuve est équilibrée, sans rien régler", () => {
    expect(player().marches).toEqual(newMarches());
    const young = createPlayer(7, NOW, NOW);
    expect(refusal(young, { type: "setMarchMode", mode: "custom" })).toBe("locked");
  });
});
