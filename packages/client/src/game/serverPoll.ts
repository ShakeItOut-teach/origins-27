import { SEASON_CLOSING } from "@o27/data";

/** Ce que l'écran sait : la dernière réponse lue, et si la dernière demande a échoué. */
export interface ServerView<T> {
  readonly reply: T | null;
  readonly failed: boolean;
}

/** Le décalage propre au joueur, en secondes, de 0 à `podiumSpreadSeconds`. */
export function pollOffsetSeconds(seed: number): number {
  const span = SEASON_CLOSING.podiumSpreadSeconds + 1;
  return ((Math.trunc(seed) % span) + span) % span;
}

export interface PollPace {
  readonly stepSeconds: number;
  readonly maxSeconds: number;
}

const PODIUM_PACE: PollPace = {
  stepSeconds: SEASON_CLOSING.podiumPollSeconds,
  maxSeconds: SEASON_CLOSING.podiumRetryMaxSeconds,
};

/** L'attente avant la prochaine demande, en millisecondes, après `failures` échecs de suite. */
export function pollWaitMs(failures: number, offsetSeconds: number, pace = PODIUM_PACE): number {
  const seconds = Math.min(pace.maxSeconds, pace.stepSeconds * 2 ** Math.min(failures, 16));
  return (seconds + offsetSeconds) * 1000;
}

export interface ServerPoll<T> {
  /** Lit la réponse ; `null` quand le serveur ne répond pas, refuse ou répond autre chose. */
  readonly load: () => Promise<T | null>;
  /** La réponse est-elle encore en attente (elle se compte) ? Alors on redemande. */
  readonly pending: (reply: T) => boolean;
  readonly onView: (view: ServerView<T>) => void;
  readonly offsetSeconds: number;
  readonly pace?: PollPace;
  /** Lance `run` dans `ms` millisecondes ; rend de quoi l'annuler. */
  readonly later?: (run: () => void, ms: number) => () => void;
  /** Ce qui annonce le retour du réseau (`online`) : la fenêtre ; absent, on ne l'écoute pas. */
  readonly network?: EventTarget;
}

const afterDelay = (run: () => void, ms: number): (() => void) => {
  const timer = setTimeout(run, ms);
  return () => {
    clearTimeout(timer);
  };
};

/** Demande tout de suite, puis tant que la réponse est en attente ou que la demande échoue. */
export function pollServer<T>({
  load,
  pending,
  onView,
  offsetSeconds,
  pace,
  later = afterDelay,
  network,
}: ServerPoll<T>): () => void {
  let alive = true;
  let failures = 0;
  let view: ServerView<T> = { reply: null, failed: false };
  /** Une demande attend son heure : elle peut être avancée. */
  let waiting = false;
  let cancel = (): void => undefined;
  const ask = (): void => {
    waiting = false;
    void load()
      .catch(() => null)
      .then((reply) => {
        if (!alive) return;
        failures = reply === null ? failures + 1 : 0;
        view = reply === null ? { ...view, failed: true } : { reply, failed: false };
        onView(view);
        if (reply === null || pending(reply)) {
          waiting = true;
          cancel = later(ask, pollWaitMs(failures, offsetSeconds, pace));
        }
      });
  };
  // Le réseau revient après une panne : on redemande sans attendre, et l'attente repart du pas ordinaire.
  const online = (): void => {
    if (!alive || !waiting || failures === 0) return;
    cancel();
    failures = 0;
    ask();
  };
  network?.addEventListener("online", online);
  ask();
  return () => {
    alive = false;
    cancel();
    network?.removeEventListener("online", online);
  };
}
