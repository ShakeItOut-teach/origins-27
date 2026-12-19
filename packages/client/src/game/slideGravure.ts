/**
 * Les gravures des organites (ADR 0134) : faites par le propriétaire, réduites à 192 points en
 * WebP dans `public/organites/`. Elles ne sont jamais dans le paquet du premier chargement : le
 * navigateur les demande quand la lame s'ouvre (règle F-15).
 */
import type { OrganelleId } from "@o27/data";

export function gravureUrl(id: OrganelleId): string {
  return `/organites/organite-${id}.webp`;
}
