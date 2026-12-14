/**
 * Les minuteries des grains en vol : chacune retire ses grains à la fin du vol. Quand l'écran
 * se ferme, on les oublie toutes, pour qu'aucune ne touche un écran qui n'est plus là.
 */

/** L'horloge du navigateur, ou une horloge de test. */
export interface Clock {
  readonly set: (run: () => void, ms: number) => number;
  readonly clear: (timer: number) => void;
}

export interface FlightTimers {
  /** Lance `run` dans `ms` millisecondes. */
  readonly after: (ms: number, run: () => void) => void;
  /** Oublie toutes les minuteries qui n'ont pas encore sonné. */
  readonly clearAll: () => void;
  /** Combien attendent encore. */
  readonly pending: () => number;
}

export function createFlightTimers(clock: Clock): FlightTimers {
  const waiting = new Set<number>();
  return {
    after: (ms, run) => {
      const timer = clock.set(() => {
        waiting.delete(timer);
        run();
      }, ms);
      waiting.add(timer);
    },
    clearAll: () => {
      for (const timer of waiting) clock.clear(timer);
      waiting.clear();
    },
    pending: () => waiting.size,
  };
}
