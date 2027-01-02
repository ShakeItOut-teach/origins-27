import { BALANCE, HEROES, HERO_IDS, TROOP_IDS } from "@o27/data";
import type { HeroId, Order, TroopId } from "@o27/data";
import { freeTroops } from "./guards";
import { heroPower, slotAccepts } from "./heroes";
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
  if (!state.marches.custom) return ableLeads(state)[march] ?? null;
  return march === 0 ? state.heroes.offense : (state.marches.plans[march]?.hero ?? null);
}

export function marchLeads(state: PlayerState): readonly (HeroId | null)[] {
  return MARCHES.map((march) => {
    const hero = plannedLead(state, march);
    return isHeroAway(state, hero) ? null : hero;
  });
}

function dealt(troops: Party): readonly Party[] {
  const hands = MARCHES.map(() => partyOf());
  let first = 0;
  for (const id of TROOP_IDS) {
    for (const [seat, hand] of hands.entries()) {
      hand[id] = Math.floor(
        (troops[id] + ((2 * hands.length - 1 - seat + first) % hands.length)) / hands.length,
      );
    }
    first = (first + troops[id]) % hands.length;
  }
  return hands;
}

function strikers(troops: Party): Party {
  const kept = partyOf(troops);
  for (const id of TROOP_IDS) if (troopRole(id) === "guard") kept[id] = 0;
  return kept;
}

export function balancedParties(troops: Party): readonly Party[] {
  const sent = strikers(troops);
  return dealt(partySize(sent) < MARCHES.length ? troops : sent);
}

function reserved(plans: readonly MarchPlan[], free: Party, skipped: readonly number[]): Party[] {
  const left = partyOf(free);
  return plans.map(({ party }, march) => {
    const taken = partyOf();
    if (skipped.includes(march)) return taken;
    for (const id of TROOP_IDS) {
      taken[id] = Math.min(party[id], left[id]);
      left[id] -= taken[id];
    }
    return taken;
  });
}

export function marchParties(state: PlayerState): readonly Party[] {
  const out = MARCHES.filter((march) => marchOut(state, march) !== null);
  return reserved(marchPlans(state), freeTroops(state), out);
}

export function marchPool(state: PlayerState): Record<TroopId, number> {
  const pool = freeTroops(state);
  const away = awayParty(state);
  for (const id of TROOP_IDS) pool[id] += away[id];
  return pool;
}

export function marchPlans(state: PlayerState): readonly MarchPlan[] {
  if (state.marches.custom) return state.marches.plans;
  return balancedParties(marchPool(state)).map((party, march) => ({
    hero: march === 0 ? null : plannedLead(state, march),
    party,
  }));
}

export function marchRoom(state: PlayerState, march: number): Record<TroopId, number> {
  const room = marchPool(state);
  const held = reserved(marchPlans(state), room, []);
  held.splice(march, 1);
  for (const party of held) for (const id of TROOP_IDS) room[id] -= party[id];
  return room;
}

const isUnset = ({ plans }: Marches): boolean => plans.every(({ party }) => partySize(party) === 0);

function customized(state: PlayerState, plans: readonly MarchPlan[]): PlayerState {
  return { ...withLead(state, plannedLead(state, 0)), marches: { custom: true, plans } };
}

function setMarch(
  state: PlayerState,
  { march, hero, party }: Extract<MarchOrder, { readonly type: "setMarch" }>,
): Outcome {
  if (hero !== null && state.heroes.owned[hero] === undefined) return { error: "noHero" };
  if (hero !== null && !leads(hero)) return { error: "wrongSlot" };
  const shown = marchPlans(state);
  const room = marchRoom(state, march);
  const kept = shown[march]?.party ?? room;
  if (TROOP_IDS.some((id) => party[id] > Math.max(room[id], kept[id])))
    return { error: "noTroops" };
  const isNew = isUnset(state.marches);
  const plans = (isNew ? shown : state.marches.plans).map((plan, index) => {
    if (index === march) return { hero: march === 0 ? null : hero, party: partyOf(party) };
    return hero !== null && plan.hero === hero ? { ...plan, hero: null } : plan;
  });
  const set = isNew ? customized(state, plans) : { ...state, marches: { custom: true, plans } };
  const { offense, defense } = set.heroes;
  const lead = offense === hero ? null : offense;
  return {
    state: {
      ...set,
      heroes: {
        ...set.heroes,
        offense: march === 0 ? hero : lead,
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
  const { plans } = state.marches;
  const copied = custom && isUnset(state.marches);
  const next = copied
    ? customized(state, marchPlans(state))
    : { ...state, marches: { custom, plans } };
  return { state: next, events: [] };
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
