/**
 * L'arrivée, les vingt premières minutes (lot 5 de la refonte v3, ADR 0147) : les pas que l'on
 * mesure (règle C-17). Chaque pas atteint est compté une fois, rangé selon le temps qu'il a pris
 * en trois allures : où les joueurs s'arrêtent (la somme des trois allures d'un pas, comparée à
 * celle du pas d'avant), et combien de temps prend chaque pas.
 *
 * - `Apex` : l'objectif lu, devant l'APEX (le temps passé sur l'écran) ;
 * - `Born` : « Naître » touché au fond de l'océan (le temps passé sur l'écran) ;
 * - `Chests` : les coffres d'arrivée ouverts ; `Cell` : la première récolte au toucher ;
 *   `Build` : le premier organite lancé ; `Map` : la première récolte sur la carte ;
 *   `Hunt` : la première chasse, le premier combat (le temps depuis la naissance).
 */

export const ARRIVAL_STEPS = ["Apex", "Born", "Chests", "Cell", "Build", "Map", "Hunt"] as const;
export type ArrivalStep = (typeof ARRIVAL_STEPS)[number];

/** Les trois allures d'un pas : vite, à son rythme, tard. */
export const ARRIVAL_PACES = ["Fast", "Slow", "Late"] as const;
export type ArrivalPace = (typeof ARRIVAL_PACES)[number];

export const ARRIVAL_FILM_GESTURES = [
  "arriveFilmStart",
  "arriveFilmEnd",
  "arriveFilmSound",
  "arriveFilmStill",
] as const;

/** `arriveSkip` : la descente passée d'un toucher ; puis chaque pas, à chacune de ses allures. */
export const ARRIVAL_GESTURES = [
  "arriveSkip",
  ...ARRIVAL_FILM_GESTURES,
  ...ARRIVAL_STEPS.flatMap(
    (step) =>
      [
        `arrive${step}${ARRIVAL_PACES[0]}`,
        `arrive${step}${ARRIVAL_PACES[1]}`,
        `arrive${step}${ARRIVAL_PACES[2]}`,
      ] as const,
  ),
] as const;
