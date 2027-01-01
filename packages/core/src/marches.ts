import { BALANCE, HEROES, HERO_IDS, TROOP_IDS } from "@o27/data";
import type { HeroId, Order, TroopId } from "@o27/data";
import { freeTroops } from "./guards";
import { assignHero, heroPower, slotAccepts } from "./heroes";
import { partyOf, partySize } from "./hunt";
import type { Party } from "./hunt";
import { isHeroAway } from "./sortie-hero";
import { groupsOut } from "./sorties";
import type { GroupSortie } from "./sorties";
import { awayParty } from "./troop-force";
import { troopRole } from "./troop-role";
import type { GameEvent, MarchPlan, Marches, OrderErrorCode, PlayerState } from "./types";

type Outcome =
  | { readonly state: PlayerState; readonly events: readonly GameEvent[] }
  | { readonly error: OrderErrorCode };

const MARCH_ORDERS = ["setMarchMode", "setMarch", "placeGuards"] as const;
export type MarchOrder = Extract<Order, { readonly type: (typeof MARCH_ORDERS)[number] }>;
export type SendOrder = Extract<Order, { readonly march?: number | undefined }>;

export const isMarchOrder = (order: Order): order is MarchOrder =>
  MARCH_ORDERS.some((type) => type === order.type);

export const MARCHES: readonly number[] = Array.from(
  { length: BALANCE.sorties.places },
  (_, march) => march,
);

export function newMarches(): Marches {
  return { custom: false, plans: MARCHES.map(() => ({ hero: null, party: partyOf() })) };
}

export function marchOut(state: Pick<PlayerState, "sorties">, march: number): GroupSortie | null {
  return groupsOut(state).find((sortie) => sortie.march === march) ?? null;
}

const leads = (hero: HeroId): boolean => slotAccepts(HEROES.heroes[hero].role, "offense");

function ableLeads(state: PlayerState): readonly HeroId[] {
  const { owned, offense, defense } = state.heroes;
  const powerOf = (hero: HeroId): number => {
    const entry = owned[hero];
    return entry === undefined ? 0 : heroPower(hero, entry);
  };
  const moves = (hero: HeroId): number => Number(HEROES.heroes[hero].role === "movement");
  return HERO_IDS.filter(
    (hero) => owned[hero] !== undefined && hero !== defense && leads(hero),
  ).sort(
    (one, other) =>
      Number(other === offense) - Number(one === offense) ||
      moves(one) - moves(other) ||
      powerOf(other) - powerOf(one),
  );
}

export function plannedLead(state: PlayerState, march: number): HeroId | null {
  return march === 0 ? state.heroes.offense : (state.marches.plans[march]?.hero ?? null);
}

export function marchLeads(state: PlayerState): readonly (HeroId | null)[] {
  const ready = (hero: HeroId | null): HeroId | null =>
    hero === null || isHeroAway(state, hero) ? null : hero;
  if (state.marches.custom) return MARCHES.map((march) => ready(plannedLead(state, march)));
  const pool = ableLeads(state).filter((hero) => !isHeroAway(state, hero));
  return MARCHES.map((march) => (marchOut(state, march) === null ? (pool.shift() ?? null) : null));
}

function dealt(troops: Party, among: number): Record<TroopId, number>[] {
  const hands = Array.from({ length: among }, () => partyOf());
  let first = 0;
  for (const id of TROOP_IDS) {
    const rest = troops[id] % among;
    hands.forEach((hand, seat) => {
      const extra = (seat - first + among) % among < rest ? 1 : 0;
      hand[id] = Math.floor(troops[id] / among) + extra;
    });
    first = (first + rest) % among;
  }
  return hands;
}

function ofRole(troops: Party, guards: boolean): Record<TroopId, number> {
  const kept = partyOf();
  for (const id of TROOP_IDS) if ((troopRole(id) === "guard") === guards) kept[id] = troops[id];
  return kept;
}

export function balancedParties(troops: Party, marches: number): readonly Party[] {
  if (marches <= 0) return [];
  const { marchMinimum } = BALANCE.sorties;
  const sent = ofRole(troops, false);
  const enough = partySize(sent) >= marchMinimum;
  const pool = enough ? sent : troops;
  const among = Math.max(1, Math.min(marches, Math.floor(partySize(pool) / marchMinimum)));
  const hands = dealt(pool, among);
  return Array.from({ length: marches }, (_, seat) => hands[seat] ?? partyOf());
}

function reserved(plans: readonly MarchPlan[], free: Party, out: readonly boolean[]): Party[] {
  const left = partyOf(free);
  return plans.map(({ party }, march) => {
    const taken = partyOf();
    if (out[march] === true) return taken;
    for (const id of TROOP_IDS) {
      taken[id] = Math.min(party[id], left[id]);
      left[id] -= taken[id];
    }
    return taken;
  });
}

export function marchParties(state: PlayerState): readonly Party[] {
  const free = freeTroops(state);
  const out = MARCHES.map((march) => marchOut(state, march) !== null);
  if (state.marches.custom) return reserved(state.marches.plans, free, out);
  const shares = [...balancedParties(free, out.filter((gone) => !gone).length)];
  return out.map((gone) => (gone ? partyOf() : (shares.shift() ?? partyOf())));
}

export function marchPool(state: PlayerState): Record<TroopId, number> {
  const pool = freeTroops(state);
  const away = awayParty(state);
  for (const id of TROOP_IDS) pool[id] += away[id];
  return pool;
}

export function marchPlans(state: PlayerState): readonly MarchPlan[] {
  const { plans } = state.marches;
  if (state.marches.custom || plans.some(({ party }) => partySize(party) > 0)) return plans;
  const shares = balancedParties(marchPool(state), MARCHES.length);
  const [, ...others] = ableLeads(state);
  return MARCHES.map((march) => ({
    hero: march === 0 ? null : (others[march - 1] ?? null),
    party: shares[march] ?? partyOf(),
  }));
}

function setMarch(
  state: PlayerState,
  order: Extract<MarchOrder, { readonly type: "setMarch" }>,
): Outcome {
  const { march, hero } = order;
  const plan = { hero: march === 0 ? null : hero, party: partyOf(order.party) };
  const plans = marchPlans(state).map((one, index) => (index === march ? plan : one));
  const set = { ...state, marches: { custom: true, plans } };
  if (march === 0) return assignHero(set, "offense", hero);
  if (hero === null) return { state: set, events: [] };
  if (state.heroes.owned[hero] === undefined) return { error: "noHero" };
  if (!leads(hero)) return { error: "wrongSlot" };
  const { offense, defense } = state.heroes;
  return {
    state: {
      ...set,
      marches: {
        custom: true,
        plans: plans.map((one, index) =>
          one.hero === hero && index !== march ? { ...one, hero: null } : one,
        ),
      },
      heroes: {
        ...state.heroes,
        offense: offense === hero ? null : offense,
        defense: defense === hero ? null : defense,
      },
    },
    events: [],
  };
}

export function marchOrder(
  state: PlayerState,
  order: Exclude<MarchOrder, { readonly type: "placeGuards" }>,
): Outcome {
  if (order.type === "setMarch") return setMarch(state, order);
  const custom = order.mode === "custom";
  if (custom === state.marches.custom) return { state, events: [] };
  const plans = custom ? marchPlans(state) : state.marches.plans;
  return { state: { ...state, marches: { custom, plans } }, events: [] };
}

export function withLead(state: PlayerState, hero: HeroId | null): PlayerState {
  return hero === state.heroes.offense
    ? state
    : { ...state, heroes: { ...state.heroes, offense: hero } };
}

export function sendMarch(
  state: PlayerState,
  march: number,
  send: (led: PlayerState) => Outcome,
): Outcome {
  if (marchOut(state, march) !== null) return { error: "marchOut" };
  const sent = send(withLead(state, marchLeads(state)[march] ?? null));
  if ("error" in sent) return sent;
  const before = state.sorties.length;
  const sorties = sent.state.sorties.map((sortie, index) =>
    index >= before && sortie.type !== "expedition" ? { ...sortie, march } : sortie,
  );
  return { ...sent, state: { ...withLead(sent.state, state.heroes.offense), sorties } };
}
