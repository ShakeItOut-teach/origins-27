/**
 * La file des ordres vers le serveur, sortie telle quelle de `store.ts` : les touchers sont
 * regroupés, les ordres partent un par un, dans l'ordre ; un envoi raté est réessayé avec le même
 * identifiant, donc jamais compté deux fois. Ses tests sont ceux du jeu branché sur le serveur
 * (`remote.test.ts`).
 */
import type { PlayerState } from "@o27/core";
import type { Order, OrderType } from "@o27/data";
import { subscriber } from "./subscriber";

/** Les touchers sont regroupés et envoyés au plus une fois par ce délai. */
const TAP_FLUSH_MS = 800;
const RETRY_MS = 3000;
/** Nombre maximal de touchers dans un seul ordre (limite du schéma). */
const MAX_TAPS_PER_ORDER = 100;

export interface OrderReply {
  readonly state: PlayerState;
  readonly refused: boolean;
}

export interface OrderQueue {
  /** Des ordres ou des touchers attendent : l'état du serveur ne remplace pas encore la prévision. */
  readonly busy: () => boolean;
  readonly forward: (order: Order, onlyIfPreviousAccepted?: boolean) => void;
  readonly ask: (order: Order, unanswered?: () => void) => Promise<boolean>;
  readonly onRefused: ListenRefusals;
  /** Le jeu reprend après un arrêt. */
  readonly resume: () => void;
  /** Le jeu s'arrête : les touchers en attente partent, puis plus rien. */
  readonly stop: () => void;
}

type OrderOf<K extends OrderType> = Extract<Order, { readonly type: K }>;
export type ListenRefusals = <K extends OrderType>(
  type: K,
  listener: (order: OrderOf<K>) => void,
) => () => void;

function createRefusals(busy: () => boolean) {
  const listeners = new Set<(order: Order) => boolean>();
  let untold: readonly Order[] = [];
  const tell = (): void => {
    if (busy()) return;
    const due = untold;
    untold = due.filter((order) => [...listeners].filter((hears) => hears(order)).length === 0);
  };
  return {
    tell,
    note(order: Order, refused: boolean) {
      untold = untold.filter(({ type }) => type !== order.type);
      if (refused) untold = [...untold, order];
    },
    listen: <K extends OrderType>(type: K, listener: (order: OrderOf<K>) => void) => {
      const leave = subscriber(listeners)((order) => {
        if (!isOf(order, type)) return false;
        listener(order);
        return true;
      });
      tell();
      return leave;
    },
  };
}

function isOf<K extends OrderType>(order: Order, type: K): order is OrderOf<K> {
  return order.type === type;
}

interface Queued {
  readonly id: string;
  readonly order: Order;
  readonly linked: boolean;
  readonly answer?: (accepted: boolean) => void;
  readonly unanswered?: (() => void) | undefined;
}

const changesZone = (order: Order | undefined): boolean =>
  order?.type === "migrate" || order?.type === "descend";

export function createOrderQueue(deps: {
  readonly send: (orderId: string, order: Order) => Promise<OrderReply>;
  readonly newId: () => string;
  readonly adopt: (server: PlayerState) => void;
}): OrderQueue {
  let tapBuffer = 0;
  let tapTimer: ReturnType<typeof setTimeout> | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let inFlight = false;
  let stopped = false;
  const queue: Queued[] = [];

  const busy = (): boolean => queue.length > 0 || tapBuffer > 0;

  const refusals = createRefusals(busy);

  const pump = (): void => {
    const head = queue[0];
    if (inFlight || stopped || head === undefined) return;
    inFlight = true;
    deps.send(head.id, head.order).then(
      (reply) => {
        inFlight = false;
        queue.shift();
        while (reply.refused && queue[0]?.linked === true) queue.shift();
        refusals.note(head.order, reply.refused);
        deps.adopt(reply.state);
        head.answer?.(!reply.refused);
        refusals.tell();
        pump();
      },
      () => {
        inFlight = false;
        head.unanswered?.();
        retryTimer = setTimeout(pump, RETRY_MS);
      },
    );
  };

  const flushTaps = (): void => {
    if (tapTimer !== null) clearTimeout(tapTimer);
    tapTimer = null;
    while (tapBuffer > 0) {
      const taps = Math.min(tapBuffer, MAX_TAPS_PER_ORDER);
      tapBuffer -= taps;
      queue.push({ id: deps.newId(), order: { type: "harvest", taps }, linked: false });
    }
    pump();
  };

  return {
    busy,
    forward(order, onlyIfPreviousAccepted = false) {
      if (order.type === "harvest") {
        tapBuffer += order.taps;
        tapTimer ??= setTimeout(flushTaps, TAP_FLUSH_MS);
        return;
      }
      flushTaps();
      const isNextZone = changesZone(order) && changesZone(queue.at(-1)?.order);
      queue.push({ id: deps.newId(), order, linked: onlyIfPreviousAccepted || isNextZone });
      pump();
    },
    ask: (order, unanswered) =>
      new Promise((answer) => {
        flushTaps();
        queue.push({ id: deps.newId(), order, linked: false, answer, unanswered });
        pump();
      }),
    onRefused: refusals.listen,
    resume() {
      stopped = false;
    },
    stop() {
      flushTaps();
      stopped = true;
      if (tapTimer !== null) clearTimeout(tapTimer);
      if (retryTimer !== null) clearTimeout(retryTimer);
    },
  };
}

interface QueueDeps {
  readonly remote?: { readonly sendOrder: (id: string, order: Order) => Promise<OrderReply> };
  readonly newId?: () => string;
}

export function queueOf(
  { remote, newId }: QueueDeps,
  adopt: (server: PlayerState) => void,
): OrderQueue | null {
  if (remote === undefined) return null;
  return createOrderQueue({
    send: (id, order) => remote.sendOrder(id, order),
    newId: newId ?? (() => crypto.randomUUID()),
    adopt,
  });
}
