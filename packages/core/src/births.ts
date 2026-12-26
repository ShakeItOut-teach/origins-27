/**
 * Ce que la cellule produit et ce que ses cellules filles mangent ; l'ordre de les faire naître,
 * les naissances et la famine.
 */
import { BALANCE, RESOURCE_IDS, TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { birthQueueAccepts, enqueueBirths, nextBatch } from "./birth-queue";
import { crisisPercent, crisisRate } from "./crisis";
import { canTrain, partySize, trainMs, trainingCost, upkeepRate, upkeepSeries } from "./hunt";
import { troopRefusal, troopShown } from "./paths";
import type { UpkeepSeries } from "./hunt";
import { capacity, productionRate } from "./stats";
import type { OrderErrorCode, PlayerState, Step, Training } from "./types";
import { lockedSize, starveLocked } from "./splice-lots";
import { openUndo } from "./undo-window";

/** Ce que la cellule produit vraiment : la production, une fois la crise de saison comptée. */
export function made(state: PlayerState, id: "sugar" | "bricks" | "proteins"): number {
  return crisisRate(state, productionRate(state, id));
}

/** Produit jusqu'à l'instant `to`, sans dépasser le stockage. */
export function produce(state: PlayerState, to: number): PlayerState {
  const elapsed = to - state.now;
  if (elapsed === 0) return state;
  const resources = { ...state.resources };
  for (const id of RESOURCE_IDS) {
    const current = state.resources[id];
    // Les cellules filles se nourrissent de sucre : la production peut devenir une dépense.
    const rate = made(state, id) - (id === "sugar" ? upkeepRate(state) : 0);
    resources[id] =
      rate >= 0
        ? // Un stock déjà au-dessus du plafond n'est jamais réduit.
          Math.max(current, Math.min(capacity(state, id), current + rate * elapsed))
        : Math.max(0, current + rate * elapsed);
  }
  return { ...state, now: to, resources };
}

/**
 * Instant de la prochaine vague de famine : le premier multiple de l'intervalle après que la
 * réserve de sucre s'est vidée. Jamais, si la production suffit ou s'il n'y a personne à la
 * maison. Entre la réserve vide et la vague, le joueur a le temps de réagir.
 */
export function hungerAt(state: PlayerState): number {
  // Personne à la maison : personne ne peut mourir de faim. On le vérifie d'abord, c'est le cas le plus courant.
  if (partySize(state.troops) + lockedSize(state) === 0) return Number.POSITIVE_INFINITY;
  const rate = made(state, "sugar") - upkeepRate(state);
  if (rate >= 0) return Number.POSITIVE_INFINITY;
  const emptyAt = state.now + Math.ceil(state.resources.sugar / -rate);
  const wave = BALANCE.troopUpkeep.famineSeconds * 1000;
  return (Math.floor(emptyAt / wave) + 1) * wave;
}

/**
 * Une vague de famine : la réserve est vide et la cellule ne peut plus nourrir tout le monde.
 * Une part des cellules filles à la maison meurt, jamais plus qu'il n'en faut pour que la
 * production suffise de nouveau. Les plus nombreuses partent d'abord.
 */
export function starve(state: PlayerState, at: number): Step {
  const data = BALANCE.troopUpkeep;
  const deficit = upkeepRate(state) - made(state, "sugar");
  const troops: Record<(typeof TROOP_IDS)[number], number> = { ...state.troops };
  const free = partySize(troops);
  const home = free + lockedSize(state);
  const count = Math.min(
    home,
    Math.ceil(deficit / data.milliPerSecond),
    Math.max(1, Math.ceil((home * data.faminePercent) / 100)),
  );
  for (let left = Math.min(free, count); left > 0; left--) {
    let biggest: (typeof TROOP_IDS)[number] = "hunter";
    for (const id of TROOP_IDS) if (troops[id] > troops[biggest]) biggest = id;
    troops[biggest] -= 1;
  }
  return {
    state: starveLocked({ ...state, troops }, count - free),
    events: count > 0 ? [{ type: "troopsStarved", at, count }] : [],
  };
}

/**
 * Une cellule fille vient de naître ; la suivante, s'il y en a, commence aussitôt. Le lot fini,
 * le suivant de la file commence (ADR 0096).
 */
export function born(state: PlayerState): Step {
  const training = state.training;
  if (training === null) return { state, events: [] };
  const grown: PlayerState = {
    ...state,
    troops: { ...state.troops, [training.troop]: state.troops[training.troop] + 1 },
  };
  return {
    state:
      training.remaining <= 1
        ? nextBatch(grown, training.nextAt)
        : {
            ...grown,
            training: {
              ...training,
              remaining: training.remaining - 1,
              nextAt: training.nextAt + trainMs(state, training.troop),
            },
          },
    events: [{ type: "troopBorn", at: training.nextAt, troop: training.troop, count: 1 }],
  };
}

/**
 * Les bornes d'un lot de naissances : aucune après `until`, et aucune à partir de `before`
 * (un événement qui passe avant elles à la même milliseconde), sauf la première.
 */
export interface BirthLimits {
  readonly until: number;
  readonly before: number;
}

/** Tout ce qu'il faut pour suivre la réserve de sucre d'une naissance à l'autre. */
interface Nursery {
  readonly base: PlayerState;
  readonly training: Training;
  /** L'intervalle entre deux naissances, en millisecondes. */
  readonly interval: number;
  readonly made: number;
  readonly cap: number;
  /** Le premier nombre de naissances à partir duquel l'entretien dépasse la production. */
  readonly hungry: number;
  readonly upkeep: UpkeepSeries;
}

/** Le premier indice de [from, to) où `test` devient vrai, `to` s'il ne l'est jamais. */
function firstWhere(from: number, to: number, test: (index: number) => boolean): number {
  let [low, high] = [from, to];
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (test(middle)) high = middle;
    else low = middle + 1;
  }
  return low;
}

/** L'entretien après `born` naissances. */
function upkeepAfter(nursery: Nursery, born: number): number {
  return nursery.upkeep(born, 1);
}

/** Ce qu'une suite de tranches à débit de même signe fait à la réserve : la règle de `produce`. */
function flow(sugar: number, amount: number, gaining: boolean, cap: number): number {
  return gaining ? Math.max(sugar, Math.min(cap, sugar + amount)) : Math.max(0, sugar + amount);
}

/** Ce que les tranches de `from` à `to` (exclu), chacune d'un intervalle, ajoutent au sucre. */
function netSugar(nursery: Nursery, from: number, to: number): number {
  const { interval, made: rate } = nursery;
  return interval * ((to - from) * rate - nursery.upkeep(from, to - from));
}

/**
 * Le sucre en réserve à l'instant de la `born`-ième naissance (au moins une). La tranche
 * avant la première naissance, puis celles qui suivent : d'abord celles où la production
 * suffit, ensuite celles où l'entretien l'emporte.
 */
function sugarAt(nursery: Nursery, born: number): number {
  const { base, training, made: rate, cap } = nursery;
  const first = rate - upkeepAfter(nursery, 0);
  const opening = first * (training.nextAt - base.now);
  let sugar = flow(base.resources.sugar, opening, first >= 0, cap);
  const turn = Math.min(born, Math.max(1, nursery.hungry));
  if (turn > 1) sugar = flow(sugar, netSugar(nursery, 1, turn), true, cap);
  if (born > turn) sugar = flow(sugar, netSugar(nursery, turn, born), false, cap);
  return sugar;
}

/** L'état juste après la `born`-ième naissance, réduit à ce que regarde la famine. */
function afterBirths(nursery: Nursery, born: number): PlayerState {
  const { base, training, interval } = nursery;
  return {
    ...base,
    now: training.nextAt + (born - 1) * interval,
    resources: { ...base.resources, sugar: sugarAt(nursery, born) },
    troops: { ...base.troops, [training.troop]: base.troops[training.troop] + born },
  };
}

/** Vrai si la famine ne passe pas avant la naissance qui suit la `born`-ième. */
function fedUntilNext(nursery: Nursery, born: number): boolean {
  const state = afterBirths(nursery, born);
  return state.now + nursery.interval <= hungerAt(state);
}

/**
 * Combien de naissances, sur les `limit` échues, ont lieu avant qu'une vague de famine ne
 * s'intercale. Tant que la réserve tient tout un intervalle, la famine ne peut pas passer ;
 * ensuite la réserve est vide et les vagues reviennent à heure fixe : au plus deux tours de
 * vague suffisent à savoir si l'une d'elles tombe entre deux naissances.
 */
function fedBirths(nursery: Nursery, limit: number): number {
  const lasting = (born: number): boolean =>
    sugarAt(nursery, born) >= nursery.interval * (upkeepAfter(nursery, born) - nursery.made);
  const from = Math.max(1, nursery.hungry);
  const short = firstWhere(from, limit, (born) => !lasting(born));
  const wave = BALANCE.troopUpkeep.famineSeconds * 1000;
  const span = 2 * Math.ceil(wave / nursery.interval) + 3;
  const end = Math.min(limit, short + span);
  for (let born = short; born < end; born++) if (!fedUntilNext(nursery, born)) return born;
  return limit;
}

/**
 * Combien de naissances, sur `limit`, laissent la production telle qu'elle est. Pendant la
 * crise, elle suit le rang du joueur, donc sa puissance : chaque cellule née la fait monter.
 * La puissance ne fait que croître avec les cellules, et l'effet de la crise ne fait que
 * baisser quand le rang monte : la production reste la même sur les premières naissances,
 * puis change pour de bon. On s'arrête à la dernière tranche produite au même rythme.
 */
function steadyCrisis(current: PlayerState, training: Training, limit: number): number {
  const percentAfter = (born: number): number =>
    crisisPercent({
      ...current,
      troops: { ...current.troops, [training.troop]: current.troops[training.troop] + born },
    });
  const percent = percentAfter(0);
  return firstWhere(1, limit, (born) => percentAfter(born) !== percent);
}

/** Combien de naissances tombent dans les bornes : la première, puis les suivantes. */
function birthsDue(training: Training, interval: number, limits: BirthLimits): number {
  const until = Math.floor((limits.until - training.nextAt) / interval) + 1;
  const before = Math.ceil((limits.before - training.nextAt) / interval);
  return Math.max(1, Math.min(training.remaining, until, before));
}

/**
 * Toutes les naissances échues d'un coup : la première à son heure, puis toutes celles qui
 * tombent avant le prochain autre événement, à coût constant (B-22). Le résultat est celui
 * qu'on obtiendrait naissance par naissance : production et entretien comptés entre deux
 * naissances, et la file s'arrête là où une vague de famine l'aurait interrompue.
 */
export function bornBatch(current: PlayerState, limits: BirthLimits): Step {
  const training = current.training;
  if (training === null) return { state: current, events: [] };
  const interval = trainMs(produce(current, training.nextAt), training.troop);
  const rate = made(current, "sugar");
  const limit = steadyCrisis(current, training, birthsDue(training, interval, limits));
  const upkeep = upkeepSeries(current, training.troop);
  const hungry = firstWhere(0, limit, (born) => upkeep(born, 1) > rate);
  const cap = capacity(current, "sugar");
  const nursery: Nursery = { base: current, training, interval, made: rate, cap, hungry, upkeep };
  const count = fedBirths(nursery, limit);
  const last = training.nextAt + (count - 1) * interval;
  const flat = produce(current, last);
  const troops = { ...current.troops, [training.troop]: current.troops[training.troop] + count };
  const left = training.remaining - count;
  const after: PlayerState = {
    ...flat,
    resources: { ...flat.resources, sugar: sugarAt(nursery, count) },
    troops,
  };
  return {
    state:
      left <= 0
        ? nextBatch(after, last)
        : { ...after, training: { ...training, remaining: left, nextAt: last + interval } },
    events: [{ type: "troopBorn", at: last, troop: training.troop, count }],
  };
}

/**
 * Pourquoi `count` cellules `troop` ne peuvent pas naître maintenant, ou `null`. Une troupe des
 * 27 chemins demande sa branche (`troopRefusal`) ; une file pleine refuse un lot de plus.
 */
export function trainingRefusal(
  state: PlayerState,
  troop: TroopId,
  count: number,
): OrderErrorCode | null {
  if (!canTrain(state)) return "notBuilt";
  if (!troopShown(state, troop)) return troopRefusal(state, troop);
  if (!birthQueueAccepts(state, troop, count)) return "busy";
  const cost = trainingCost(troop, count);
  return RESOURCE_IDS.some((id) => state.resources[id] < cost[id]) ? "insufficient" : null;
}

/**
 * L'ordre de faire naître des cellules filles : payées d'avance, elles naissent une à une au
 * Centrosome. Si d'autres naissent déjà, elles attendent leur tour dans la file (ADR 0096).
 */
export function trainTroop(
  state: PlayerState,
  troop: TroopId,
  count: number,
): Step | { readonly error: OrderErrorCode } {
  const refusal = trainingRefusal(state, troop, count);
  if (refusal !== null) return { error: refusal };
  const paid = trainingCost(troop, count);
  const resources = { ...state.resources };
  for (const id of RESOURCE_IDS) resources[id] -= paid[id];
  const queued = enqueueBirths({ ...state, resources }, troop, count, paid);
  const launched = { target: "training", what: troop, level: count } as const;
  return { state: openUndo(queued, launched, paid), events: [] };
}
