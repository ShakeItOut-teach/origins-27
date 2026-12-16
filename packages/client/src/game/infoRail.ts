/**
 * Les repères (ADR 0085), dans la barre du haut à gauche de la bouée (ADR 0128) : ce qui s'ouvre,
 * ce qui se ferme, ce qui s'efface. Le composant `ui/InfoRail.tsx` ne fait que suivre ces décisions.
 */

/**
 * La variable CSS où s'écrit la hauteur de ce qu'ouvre un repère : la page d'onglet descend
 * d'autant, au lieu d'être cachée sous la bulle (ui/InfoRail.css, ADR 0128).
 */
export const POP_ROOM = "--rail-pop-room";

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
 * cet élément est rangé dans les repères eux-mêmes (`inRail` : le bouton de la crise, dans
 * « Alertes »), qui reste alors à l'écran. On le lit dans la page, et non à sa place : une
 * rubrique sous le contenu, son milieu dedans, est bien cachée (ADR 0092).
 */
export function hidesTarget(pop: Box, target: Box & { readonly inRail: boolean }): boolean {
  return overlaps(pop, target) && !target.inRail;
}

/** Ce que les repères savent de l'un d'eux pour décider : son nom, et sa marque de réveil. */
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
 * referme s'il cacherait l'élément que montre un tuto : son cadre et la main suffisent, et son
 * icône reste là. Ouvert d'un toucher, il reste : le joueur l'a voulu, et « Passer » doit
 * toujours être à portée (ADR 0068).
 */
export function staysOpen(how: RailOpening, hides: boolean): boolean {
  return how === "touch" || !hides;
}

/** Ce qui referme la bulle d'un repère : un toucher hors des repères, ou Échap. */
export type RailEvent =
  | { readonly kind: "pointer"; readonly inside: boolean }
  | { readonly kind: "key"; readonly key: string };

export function closesRail(event: RailEvent): boolean {
  return event.kind === "pointer" ? !event.inside : event.key === "Escape";
}
