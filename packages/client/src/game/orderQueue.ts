/**
 * La file des ordres vers le serveur, sortie telle quelle de `store.ts` : les touchers sont
 * regroupés, les ordres partent un par un, dans l'ordre ; un envoi raté est réessayé avec le même
 * identifiant, donc jamais compté deux fois. Ses tests sont ceux du jeu branché sur le serveur
 * (`remote.test.ts`).
 */
import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";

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
  readonly onRefused: (listener: (order: Order) => void) => () => void;
  /** Le jeu reprend après un arrêt. */
  readonly resume: () => void;
  /** Le jeu s'arrête : les touchers en attente partent, puis plus rien. */
  readonly stop: () => void;
}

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
  const refusals = new Set<(order: Order) => void>();
  const queue: { readonly id: string; readonly order: Order; readonly linked: boolean }[] = [];

  const pump = (): void => {
    const head = queue[0];
    if (inFlight || stopped || head === undefined) return;
    inFlight = true;
    deps.send(head.id, head.order).then(
      (reply) => {
        inFlight = false;
        queue.shift();
        if (reply.refused && queue[0]?.linked === true) queue.shift();
        deps.adopt(reply.state);
        if (reply.refused) for (const tell of refusals) tell(head.order);
        pump();
      },
      () => {
        inFlight = false;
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
    busy: () => queue.length > 0 || tapBuffer > 0,
    forward(order, onlyIfPreviousAccepted = false) {
      if (order.type === "harvest") {
        tapBuffer += order.taps;
        tapTimer ??= setTimeout(flushTaps, TAP_FLUSH_MS);
        return;
      }
      flushTaps();
      queue.push({ id: deps.newId(), order, linked: onlyIfPreviousAccepted });
      pump();
    },
    onRefused(listener) {
      refusals.add(listener);
      return () => {
        refusals.delete(listener);
      };
    },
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
