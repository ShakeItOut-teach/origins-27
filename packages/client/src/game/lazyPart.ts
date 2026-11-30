import { recordCrash } from "./crash";

/** Où en est un morceau du jeu chargé à la demande. */
export type PartState<T> =
  | { readonly status: "waiting" }
  | { readonly status: "ready"; readonly value: T }
  | { readonly status: "failed"; readonly tries: number };

/** Un morceau du jeu chargé à la demande, que l'écran écoute. */
export interface Part<T> {
  /** L'état présent : le même objet tant qu'il ne change pas. */
  readonly read: () => PartState<T>;
  readonly subscribe: (listener: () => void) => () => void;
  /**
   * Lance le chargement, s'il n'est ni en cours ni arrivé ; après une panne, le relance.
   * La promesse rendue ne rejette jamais.
   */
  readonly start: () => Promise<void>;
}

const WAITING = { status: "waiting" } as const;

/**
 * Un morceau du jeu chargé à la demande peut ne pas arriver : réseau coupé, ou version
 * remplacée en ligne entre-temps. Son échec n'atteint jamais le rendu, où React démonterait
 * tout (page blanche, règle F-05) : l'écran montre l'attente, puis le morceau, ou la panne.
 */
export function createPart<T>(load: () => Promise<T>): Part<T> {
  let state: PartState<T> = WAITING;
  let running: Promise<void> | null = null;
  let tries = 0;
  const listeners = new Set<() => void>();
  const set = (next: PartState<T>): void => {
    state = next;
    for (const listener of listeners) listener();
  };
  return {
    read: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    start() {
      if (running !== null) return running;
      if (state.status === "failed") set(WAITING);
      running = load().then(
        (value) => {
          set({ status: "ready", value });
        },
        () => {
          // L'échec est noté puis montré : le joueur peut réessayer.
          tries += 1;
          recordCrash("morceau_absent");
          running = null;
          set({ status: "failed", tries });
        },
      );
      return running;
    },
  };
}

/**
 * Ce que propose un morceau qui ne vient pas : réessayer, puis recharger la page. Un
 * navigateur peut retenir l'échec d'un morceau ; seul un rechargement l'oublie.
 */
export function failedAction(tries: number): "retry" | "reload" {
  return tries < 2 ? "retry" : "reload";
}

/**
 * Variante plus ancienne : si le morceau ne vient pas, on rend `nothing` ; le chargement sera
 * retenté la fois suivante.
 */
export function orNothing<T>(load: () => Promise<T>, nothing: T): () => Promise<T> {
  // L'échec est réparé : le joueur garde son jeu, sans ce morceau.
  return () => load().catch(() => nothing);
}
