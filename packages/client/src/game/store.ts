/**
 * Couche de jeu du client.
 *
 * Sans serveur (développement, tests) : la partie tourne sur le moteur dans le navigateur.
 * Avec serveur : le moteur local sert à prévoir l'effet d'un ordre tout de suite, puis
 * l'écran s'aligne sur la réponse du serveur, qui fait foi. Les ordres partent un par un,
 * dans l'ordre ; un envoi raté est réessayé avec le même identifiant, donc jamais compté deux fois.
 */
import {
  advance,
  applyOrder,
  awaitsDuel,
  createPlayer,
  deserializeState,
  serializeState,
  stampPresence,
  sortiesOf,
} from "@o27/core";
import type { AbsenceNews, AbsenceSummary, GameEvent, OrderResult, PlayerState } from "@o27/core";
import type { FriendRaidsRead, Order, RaidingFriendRead, SanctionNoticeRead } from "@o27/data";
import type { Invited } from "./friendLink";
import { noRequestHeard, requestReaders, requestsRead } from "./friendRequests";
import type { FriendPageHeard, RequestReaders, RequestsHeard } from "./friendRequests";
import { nameActions } from "./nameActions";
import type { NameActions } from "./nameActions";
import { ownName } from "./ownName";
import { queueOf } from "./orderQueue";
import type { OrderQueue, OrderReply } from "./orderQueue";
import {
  NO_VISIT,
  absenceSeen,
  awaitsFirstVisit,
  heardVisit,
  localVisit,
  raiderClosed,
  visitMissed,
} from "./returnNews";
import type { Visits } from "./returnNews";
import { createRetry } from "./retry";
import type { VisitKind } from "./retry";
import { AccountsFullError, SessionLostError } from "./session";
import { writeText } from "./shelf";
import { subscriber } from "./subscriber";

export const SAVE_KEY = "o27.partie-locale.v1";
const TICK_MS = 250;
const SAVE_EVERY_MS = 5000;
/**
 * Un combat entre humains se joue chez le serveur : passé son heure, l'appareil lui redemande
 * l'état au plus une fois par ce délai, jusqu'à recevoir le résultat.
 */
const DUEL_POLL_MS = 15_000;

/** Le joueur attend-il le serveur : un combat contre un humain, ou des renforts partis ? */
export function awaitsServer(state: PlayerState, now: number): boolean {
  const waits = sortiesOf(state, "raid").some((raid) => awaitsDuel(raid) && now >= raid.resolveAt);
  if (waits) return true;
  const escort = state.escort;
  return escort !== null && escort.returnsAt === null && now >= escort.arrivesAt;
}

export type FriendTaking = "none" | "sent" | "unanswered";

export interface GameStore extends RequestReaders, NameActions {
  readonly getState: () => PlayerState;
  readonly subscribe: (listener: () => void) => () => void;
  readonly onEvents: (listener: (events: readonly GameEvent[]) => void) => () => void;
  readonly onRefused: OrderQueue["onRefused"];
  readonly send: SendOrder;
  readonly start: () => () => void;
  /** Ce qui s'est passé depuis la dernière visite, s'il y a quelque chose à raconter. */
  readonly getAbsence: () => AbsenceSummary | null;
  /** Le bilan du retour a été vu : il s'efface. */
  readonly dismissAbsence: () => void;
  /** L'instant à partir duquel un combat est neuf ; `null` avant la première visite. */
  readonly getFreshSince: () => number | null;
  /** Vrai tant que la première visite n'a ni répondu ni échoué : l'écran attend pour s'ouvrir. */
  readonly awaitsFirstVisit: () => boolean;
  readonly awaitsNews: () => boolean;
  /** La page se cache : le joueur part, on fige ce qu'il a. */
  readonly leave: () => void;
  /** La page revient : le jeu redemande ce qui s'est passé. */
  readonly back: () => void;
  /** Faux tant qu'on attend le premier état du serveur pour un joueur sans partie connue. */
  readonly isReady: () => boolean;
  readonly isSettled: () => boolean;
  readonly isSilent: () => boolean;
  /** La sanction que le joueur n'a pas encore vue, jointe à la dernière visite (R-142d). */
  readonly getSanction: () => SanctionNoticeRead | null;
  readonly getRaiding: () => readonly number[];
  readonly getRaider: () => RaidingFriendRead | null;
  readonly closeRaider: (id: number, understood: boolean) => void;
  readonly getFriendChests: () => number;
  readonly takeFriendChests: () => Promise<boolean>;
  readonly getFriendTaking: () => FriendTaking;
  readonly friendPageAsked: () => (page: FriendPageHeard) => void;
  readonly getInvited: () => Invited | null;
}

export type SendOrder = (order: Order, onlyIfPreviousAccepted?: boolean) => OrderResult;

/** Le serveur, vu du client. Une promesse rejetée veut dire « pas de réponse, réessayer ». */
export interface Remote {
  readonly fetchState: () => Promise<{
    readonly state: PlayerState;
    /** Le bilan ; celui d'un serveur d'avant n'a pas tous les champs (règle C-16). */
    readonly absence: AbsenceNews | null;
    /** Absente d'un site d'essai sans serveur. */
    readonly sanction?: SanctionNoticeRead | null;
    readonly friendRaids?: FriendRaidsRead | null;
    readonly friendChests?: number | null;
    readonly friendRequests?: number | null;
    readonly invited?: Invited | null;
  }>;
  readonly sendOrder: (orderId: string, order: Order) => Promise<OrderReply>;
  readonly raiderSeen?: (id: number) => void;
}

export interface StoreDeps {
  readonly clock: () => number;
  readonly storage: Pick<Storage, "getItem" | "setItem">;
  readonly newSeed: () => number;
  readonly remote?: Remote;
  readonly newId?: () => string;
  /** Où ranger la partie ; l'essai accéléré a la sienne. */
  readonly saveKey?: string;
  readonly page?: EventTarget;
}

function readKept(kept: string | null): PlayerState | null {
  try {
    return kept === null ? null : deserializeState(kept);
  } catch {
    return null;
  }
}

function keptGame({ storage, saveKey = SAVE_KEY, remote }: StoreDeps) {
  let kept = storage.getItem(saveKey);
  return {
    saved: readKept(kept),
    keep: (state: PlayerState, fromServer = false): void => {
      const stored = storage.getItem(saveKey);
      if (remote !== undefined && stored !== kept) {
        if (!fromServer) return;
        const holds = (text: string | null) => readKept(text)?.seed === state.seed;
        if (holds(kept) && !holds(stored)) return;
      }
      const next = serializeState(state);
      if (writeText(storage, saveKey, next)) kept = next;
    },
  };
}

interface Heard {
  visits: Visits;
  takes: number;
  taking: FriendTaking;
  silent: boolean;
  asking: number;
  readonly requests: RequestsHeard;
  readonly closed: number[];
}

const nothingHeard = (seenAt: number | null): Heard => ({
  visits: { ...NO_VISIT, seenAt },
  takes: 0,
  taking: "none",
  silent: false,
  asking: 0,
  requests: noRequestHeard(),
  closed: [],
});

function friendChestReaders(
  heard: Heard,
  orders: OrderQueue | null,
  write: (visits: Visits) => void,
): Pick<GameStore, "getFriendChests" | "takeFriendChests" | "getFriendTaking" | "friendPageAsked"> {
  const taken = (taking: FriendTaking): void => {
    heard.takes += 1;
    heard.taking = taking;
    write({ ...heard.visits, friendChests: 0 });
  };
  return {
    getFriendChests: () => heard.visits.friendChests,
    getFriendTaking: () => heard.taking,
    async takeFriendChests() {
      if (orders === null) return false;
      taken("sent");
      const accepted = await orders.ask({ type: "takeFriendChests" }, () => {
        heard.taking = "unanswered";
        write(heard.visits);
      });
      taken("none");
      return accepted;
    },
    friendPageAsked() {
      const { takes } = heard;
      return ({ chests, requests }) => {
        const visits = requestsRead(heard.requests, heard.visits, requests);
        const current = takes === heard.takes && heard.taking === "none";
        write(current && chests !== undefined ? { ...visits, friendChests: chests } : visits);
      };
    },
  };
}

/** Ce que l'écran lit des visites, et le bilan vu qui s'efface. */
function visitReaders(
  heard: Heard,
  remote: Remote | undefined,
  orders: OrderQueue | null,
  notify: () => void,
) {
  const write = (visits: Visits): void => {
    heard.visits = visits;
    notify();
  };
  return {
    getAbsence: () => heard.visits.absence,
    getSanction: () => heard.visits.sanction,
    getFreshSince: () => heard.visits.freshSince,
    awaitsFirstVisit: () => awaitsFirstVisit(heard.visits),
    isSilent: () => heard.silent,
    awaitsNews: () => heard.asking > 0,
    dismissAbsence() {
      write(absenceSeen(heard.visits));
    },
    getRaiding: () => heard.visits.raiding,
    getRaider: () => heard.visits.raiders[0] ?? null,
    closeRaider(id: number, understood: boolean) {
      heard.closed.push(id);
      write(raiderClosed(heard.visits, id));
      if (understood) remote?.raiderSeen?.(id);
    },
    getInvited: () => heard.visits.invited,
    ...friendChestReaders(heard, orders, write),
    ...requestReaders(heard, write),
  };
}

function newGame({ clock, newSeed }: StoreDeps): PlayerState {
  const now = clock();
  return createPlayer(newSeed(), now, now);
}

const neverRefused: OrderQueue["onRefused"] = () => () => undefined;

function hearing(
  ticks: Set<() => void>,
  events: Set<(events: readonly GameEvent[]) => void>,
  orders: OrderQueue | null,
): Pick<GameStore, "subscribe" | "onEvents" | "onRefused" | "isSettled"> {
  return {
    subscribe: subscriber(ticks),
    onEvents: subscriber(events),
    onRefused: orders?.onRefused ?? neverRefused,
    isSettled: () => orders?.busy() !== true,
  };
}

function visitAsked(heard: Heard, tells: boolean, notify: () => void) {
  const { takes, closed, requests } = heard;
  const [before, reads] = [closed.length, requests.reads];
  heard.asking += Number(tells);
  if (tells) notify();
  const answered = (reply: Awaited<ReturnType<Remote["fetchState"]>>, tell: boolean): void => {
    heard.asking -= Number(tells);
    const current = takes === heard.takes && heard.taking === "none";
    const told = current ? reply : { ...reply, friendChests: 0 };
    const known = reads === heard.requests.reads ? told : { ...told, friendRequests: null };
    heard.visits = heardVisit(heard.visits, known, tell, heard.closed.slice(before));
    heard.silent = false;
  };
  const missed = (error: unknown): void => {
    heard.asking -= Number(tells);
    heard.visits = visitMissed(heard.visits);
    heard.silent = !(error instanceof AccountsFullError || error instanceof SessionLostError);
  };
  return { answered, missed };
}

const duelsAwaited = (state: PlayerState): number =>
  sortiesOf(state, "raid").filter(awaitsDuel).length;

/**
 * Le suivi des combats joués chez le serveur, toutes les 15 s. Une visite qui raconte (ouverture,
 * retour de la page) en tient lieu, et aucun suivi ne part tant qu'elle n'a pas répondu, nouveaux
 * essais compris : arrivé avant elle, le suivi poserait le cliché sans rien raconter.
 */
function followClock(): {
  readonly asked: (at: number) => void;
  readonly answered: () => void;
  readonly reset: (at: number) => void;
  readonly due: (at: number, state: PlayerState) => boolean;
  readonly watching: (
    count: () => number,
    adopt: (server: PlayerState) => void,
  ) => (server: PlayerState) => void;
} {
  let last = 0;
  let telling = 0;
  let owed = false;
  return {
    asked(at) {
      telling += 1;
      last = at;
      owed = false;
    },
    answered() {
      telling = Math.max(0, telling - 1);
    },
    reset(at) {
      telling = 0;
      last = at;
      owed = false;
    },
    due(at, state) {
      if (!owed && !awaitsServer(state, at)) return false;
      if (telling > 0 || at - last < DUEL_POLL_MS) return false;
      last = at;
      owed = false;
      return true;
    },
    watching: (count, adopt) => (server) => {
      const before = count();
      adopt(server);
      owed ||= count() < before;
    },
  };
}

export function createStore(deps: StoreDeps): GameStore {
  const { remote } = deps;
  const { saved, keep } = keptGame(deps);
  let state = saved ?? newGame(deps);
  let ready = remote === undefined || saved !== null;
  let lastSave = 0;
  let started = false;
  const heard = nothingHeard(saved?.presence?.at ?? null);
  /** La page est cachée : un départ que le réseau n'a pas porté se redit. */
  let away = false;
  /** Écart entre l'horloge du serveur et celle de l'appareil. */
  let clockOffset = 0;
  let stopped = false;
  const follow = followClock();
  const own = ownName();
  const listeners = new Set<() => void>();
  const eventListeners = new Set<(events: readonly GameEvent[]) => void>();

  /** L'horloge de l'appareil peut reculer ; le jeu, jamais. */
  const now = (): number => Math.max(deps.clock() + clockOffset, state.now);
  const retry = createRetry(follow, now, deps.page);

  const save = (fromServer?: boolean): void => {
    if (!ready) return;
    keep(state, fromServer);
    lastSave = state.now;
  };

  const notify = (): void => {
    for (const listener of listeners) listener();
  };

  const commit = (next: PlayerState, events: readonly GameEvent[], forceSave: boolean): void => {
    state = next;
    if (forceSave || state.now - lastSave >= SAVE_EVERY_MS) save();
    notify();
    if (events.length > 0) for (const listener of eventListeners) listener(events);
  };

  /** Le serveur fait foi : son état remplace la prévision, sauf si des ordres attendent encore. */
  const adopt = (server: PlayerState): void => {
    clockOffset = server.now - deps.clock();
    if (orders?.busy() === true) return;
    state = own.keep(advance(server, Math.max(deps.clock() + clockOffset, server.now)).state);
    ready = true;
    save(true);
    notify();
  };

  const orders = queueOf(
    deps,
    follow.watching(() => duelsAwaited(state), adopt),
  );

  /**
   * Une visite au serveur. `tell` : à l'ouverture et au retour de la page, elle raconte le bilan.
   * `leave` : la page se cache, elle ne pose que le cliché, et cesse au retour. `follow` : le
   * suivi d'un combat joué chez le serveur, le joueur est là — l'état et le repère, sans bilan.
   */
  const visit = (kind: VisitKind, again = false): void => {
    // Sans serveur, rien à demander : l'appareil raconte lui-même.
    if (remote === undefined || stopped || (kind === "leave" && !away)) return;
    if (!again) retry.fresh(kind);
    const { answered, missed } = visitAsked(heard, kind === "tell" && !again, notify);
    remote.fetchState().then(
      (reply) => {
        if (kind === "tell") follow.answered();
        answered(reply, kind === "tell");
        adopt(reply.state);
        notify();
      },
      (error: unknown) => {
        missed(error);
        notify();
        retry.after(error, visit, kind);
      },
    );
  };

  return {
    getState: () => state,
    ...visitReaders(heard, remote, orders, notify),
    isReady: () => ready,
    ...nameActions(own, () => state, commit),
    ...hearing(listeners, eventListeners, orders),
    send(order, onlyIfPreviousAccepted) {
      const result = applyOrder(state, order, now());
      if (result.ok) {
        // Le joueur est là : comme le serveur, on fige ce qu'il a pour le prochain bilan.
        commit(stampPresence(result.state, result.state.now), result.events, true);
        orders?.forward(order, onlyIfPreviousAccepted);
      }
      return result;
    },
    leave() {
      away = true;
      if (!started) return;
      visit("leave");
      if (remote !== undefined) return;
      const step = advance(state, now());
      commit(stampPresence(step.state, step.state.now), step.events, true);
    },
    back() {
      away = false;
      if (!started) return;
      visit("tell");
      if (remote !== undefined) return;
      const [visits, step] = localVisit(heard.visits, state, advance(state, now()));
      heard.visits = visits;
      commit(step.state, step.events, true);
    },
    start() {
      stopped = false;
      orders?.resume();
      const tick = (): void => {
        const before = state;
        let step = advance(state, now());
        if (!started) {
          started = true;
          // Avec un serveur, c'est lui qui raconte l'absence.
          if (remote === undefined) [heard.visits, step] = localVisit(heard.visits, before, step);
        }
        commit(step.state, step.events, step.events.length > 0);
        // Page cachée, pas de suivi : le retour redemandera tout, bilan compris.
        if (!away && follow.due(now(), state)) visit("follow");
      };
      // Une visite d'avant l'arrêt ne répondra plus ; celle d'ouverture tient lieu de premier suivi.
      follow.reset(now());
      tick();
      visit("tell");
      const timer = setInterval(tick, TICK_MS);
      return () => {
        clearInterval(timer);
        orders?.stop();
        stopped = true;
        retry.stop();
        save();
      };
    },
  };
}
