/**
 * La colonne des repères, à gauche sous les compteurs (ADR 0085) : ce qui s'ouvre, ce qui se
 * ferme, ce qui s'efface. Le composant `ui/InfoRail.tsx` ne fait que suivre ces décisions.
 */

/** Un rectangle à l'écran, en pixels. */
export interface Box {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}

/** Deux rectangles se chevauchent-ils ? Se toucher par un bord ne compte pas. */
export function overlaps(a: Box, b: Box): boolean {
  return (
    a.left < b.left + b.width &&
    b.left < a.left + a.width &&
    a.top < b.top + b.height &&
    b.top < a.top + a.height
  );
}

/**
 * Le contenu ouvert cache-t-il l'élément que montre un tuto ? Oui s'il le recouvre, sauf quand
 * cet élément est dans le contenu lui-même (le bouton de la crise, rangé dans « Alertes ») : son
 * milieu tombe alors dans le contenu, qui reste à l'écran.
 */
export function hidesTarget(pop: Box, target: Box): boolean {
  const middle = { top: target.top + target.height / 2, left: target.left + target.width / 2 };
  const inside =
    middle.top >= pop.top &&
    middle.top <= pop.top + pop.height &&
    middle.left >= pop.left &&
    middle.left <= pop.left + pop.width;
  return overlaps(pop, target) && !inside;
}

/** Ce que la colonne sait d'un repère pour décider : son nom, et sa marque de réveil. */
export interface RailWake {
  readonly id: string;
  /** Quand cette valeur change, le repère s'ouvre de lui-même (un nouvel objectif de tuto). */
  readonly wake?: string;
}

/**
 * Les repères qui se réveillent. Un repère dont la marque change s'ouvre de lui-même, sauf si un
 * autre est déjà ouvert : on ne ferme jamais ce que le joueur est en train de lire. Un repère
 * qui disparaît se ferme, et sa marque est oubliée : s'il revient, il se réveille de nouveau.
 */
export function wakeRail(
  seen: ReadonlyMap<string, string>,
  items: readonly RailWake[],
  open: string | null,
): { readonly open: string | null; readonly seen: ReadonlyMap<string, string> } {
  const next = new Map<string, string>();
  let opened = items.some((item) => item.id === open) ? open : null;
  for (const item of items) {
    if (item.wake === undefined) continue;
    next.set(item.id, item.wake);
    if (seen.get(item.id) !== item.wake) opened ??= item.id;
  }
  return { open: opened, seen: next };
}

/** Toucher un repère : l'ouvrir (en fermant l'autre), ou le refermer s'il était ouvert. */
export function toggleRail(
  open: string | null,
  id: string,
): { readonly open: string | null; readonly opened: boolean } {
  return open === id ? { open: null, opened: false } : { open: id, opened: true };
}

/** Comment un repère s'est ouvert : de lui-même (un nouvel objectif), ou d'un toucher. */
export type RailOpening = "wake" | "touch";

/**
 * Le repère ouvert reste-t-il ouvert, une fois posé à l'écran ? Ouvert de lui-même, il se
 * referme s'il cacherait l'élément que montre un tuto : l'anneau et la flèche suffisent, et son
 * icône reste là. Ouvert d'un toucher, il reste : le joueur l'a voulu, et « Passer » doit
 * toujours être à portée (ADR 0068).
 */
export function staysOpen(how: RailOpening, hides: boolean): boolean {
  return how === "touch" || !hides;
}

/** Ce qui referme la colonne : un toucher hors d'elle, ou Échap. */
export type RailEvent =
  | { readonly kind: "pointer"; readonly inside: boolean }
  | { readonly kind: "key"; readonly key: string };

export function closesRail(event: RailEvent): boolean {
  return event.kind === "pointer" ? !event.inside : event.key === "Escape";
}
