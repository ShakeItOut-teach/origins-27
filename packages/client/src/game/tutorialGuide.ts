/**
 * Le guide du tuto (ADR 0137, demande du propriétaire du 19/12/2026) : une petite bactérie gravée
 * posée sur l'élément à toucher (`ui/TutorialGuideArt.css`). Touchée, elle file à la nage depuis sa
 * place exacte (`ui/TutorialGuide.tsx`). Ici, ce qui se décide sans écran : où elle se tient, et
 * quelles nages restent à l'écran.
 */

/** La marque posée sur l'élément montré pendant que son guide file : sa place reste vide. */
export const SWIM = "data-tuto-swim";

/** Ce qui bouge dans une nage : la bactérie et ses trois bulles. */
export const SWIM_PARTS = 4;

export const MAX_SWIMS = 2;

export function tutoMoving(swims: number): number {
  return 2 + swims * SWIM_PARTS;
}

/** Un point de l'écran, en pixels. */
export interface Spot {
  readonly x: number;
  readonly y: number;
}

/** Une nage à l'écran : d'où elle part, vers où, et l'élément dont le guide s'est absenté. */
export interface Swim<E> extends Spot {
  readonly id: number;
  readonly element: E;
  readonly turn: string;
  readonly transform: string;
}

/**
 * Là où se tient le guide : le coin intérieur de l'élément montré (sous sa bordure), plus la place
 * que sa feuille donne au guide, lue en pixels (`top` et `left` de son `::after`). Une place
 * illisible : la bactérie part du point touché.
 */
export function guideSpot(
  inner: { readonly left: number; readonly top: number },
  place: { readonly left: string; readonly top: string; readonly transform: string },
  touch: Spot,
): Spot & { readonly transform: string } {
  const left = Number.parseFloat(place.left);
  const top = Number.parseFloat(place.top);
  if (!Number.isFinite(left) || !Number.isFinite(top)) return { ...touch, transform: "none" };
  return { x: inner.left + left, y: inner.top + top, transform: place.transform };
}

/** Ce qui reste à l'écran, et l'élément qui retrouve son guide (`null` : aucun). */
export interface SwimsAfter<E> {
  readonly swims: Swim<E>[];
  readonly free: E | null;
}

/** L'élément de la nage qui s'en va retrouve son guide, sauf si une autre nage part de lui. */
function leave<E>(left: Swim<E>[], gone: Swim<E> | undefined): SwimsAfter<E> {
  if (gone === undefined) return { swims: left, free: null };
  const busy = left.some((swim) => swim.element === gone.element);
  return { swims: left, free: busy ? null : gone.element };
}

/** Une nage de plus ; la plus ancienne s'en va s'il y en a déjà deux. */
export function addSwim<E>(swims: readonly Swim<E>[], next: Swim<E>): SwimsAfter<E> {
  const all = [...swims, next];
  return leave(all.slice(-MAX_SWIMS), all.length > MAX_SWIMS ? all[0] : undefined);
}

/**
 * Une nage finie : elle quitte l'écran, et son élément retrouve son guide, sauf si une autre nage
 * partie de lui file encore.
 */
export function endSwim<E>(swims: readonly Swim<E>[], id: number): SwimsAfter<E> {
  return leave(
    swims.filter((swim) => swim.id !== id),
    swims.find((swim) => swim.id === id),
  );
}
