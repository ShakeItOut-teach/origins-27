/**
 * La file des ordres vers le serveur, sortie telle quelle de `store.ts` : les ordres partent un par
 * un, dans l'ordre ; un envoi raté est réessayé avec le même identifiant, donc jamais compté deux
 * fois. Ses tests sont ceux du jeu branché sur le serveur
 * (`remote.test.ts`).
 */
import type { PlayerState } from "@o27/core";
import type { Order, OrderType } from "@o27/data";
import { subscriber } from "./subscriber";

const RETRY_MS = 3000;

export interface OrderReply {
  readonly state: PlayerState;
  readonly refused: boolean;
  readonly code?: string | undefined;
}

export interface OrderQueue {
  /** Des ordres attendent : l'état du serveur ne remplace pas encore la prévision. */
  readonly busy: () => boolean;
  readonly forward: (order: Order, onlyIfPreviousAccepted?: boolean) => void;
  readonly ask: (order: Order, unanswered?: () => void) => Promise<boolean>;
  readonly onRefused: ListenRefusals;
  /** Le jeu reprend après un arrêt. */
  readonly resume: () => void;
  /** Le jeu s'arrête : plus rien ne part. */
  readonly stop: () => void;
}

type OrderOf<K extends OrderType> = Extract<Order, { readonly type: K }>;
export type ListenRefusals = <K extends OrderType>(
  type: K,
  listener: (order: OrderOf<K>, code: string | null) => boolean | undefined,
) => () => void;

const objectOf = (order: Order): string =>
  order.type === "useBoost" ? `${order.type}:${order.target}` : order.type;

export const isSameObject = (one: Order, other: Order): boolean =>
  objectOf(one) === objectOf(other);

export const neverRefused: ListenRefusals = () => () => undefined;

interface Refused {
  readonly order: Order;
  readonly code: string | null;
}

function createRefusals(busy: () => boolean) {
  const listeners = new Set<(refused: Refused) => boolean>();
  let untold: readonly Refused[] = [];
  const tell = (): void => {
    if (busy()) return;
    const due = untold;
    untold = due.filter((one) => [...listeners].filter((hears) => hears(one)).length === 0);
  };
  return {
    tell,
    note(order: Order, { refused, code }: OrderReply) {
      untold = untold.filter((one) => !isSameObject(one.order, order));
      if (refused) untold = [...untold, { order, code: code ?? null }];
    },
    listen: <K extends OrderType>(
      type: K,
      listener: (order: OrderOf<K>, code: string | null) => boolean | undefined,
    ) => {
      const leave = subscriber(listeners)(({ order, code }) => {
        if (!isOf(order, type)) return false;
        return listener(order, code) !== false;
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
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let inFlight = false;
  let stopped = false;
  const queue: Queued[] = [];

  const busy = (): boolean => queue.length > 0;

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
        refusals.note(head.order, reply);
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

  return {
    busy,
    forward(order, onlyIfPreviousAccepted = false) {
      const isNextZone = changesZone(order) && changesZone(queue.at(-1)?.order);
      queue.push({ id: deps.newId(), order, linked: onlyIfPreviousAccepted || isNextZone });
      pump();
    },
    ask: (order, unanswered) =>
      new Promise((answer) => {
        queue.push({ id: deps.newId(), order, linked: false, answer, unanswered });
        pump();
      }),
    onRefused: refusals.listen,
    resume() {
      stopped = false;
    },
    stop() {
      stopped = true;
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
