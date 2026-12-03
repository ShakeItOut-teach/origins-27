/**
 * La fermeture de la saison à l'écran (R-139, tâche A5 ; spécification fin de saison, parties 4
 * et 7) : le compte à rebours du dernier jour, et la ligne qui dit les choix d'une espèce.
 */
import { seasonDay, seasonEndsAt, seasonOver } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { SEASON_DAYS } from "@o27/data";
import type { ClosedSpecies, PodiumReply } from "./podium";
import { formatCountdown, translate } from "./text";
import type { Lang } from "./text";

/** La saison est close : plus aucune action, l'écran de fermeture prend la place du jeu. */
export function seasonClosed(state: PlayerState): boolean {
  return seasonOver(state, state.now);
}

/**
 * Le dernier jour, l'heure exacte de la fermeture et le temps qui reste ; `null` avant ce jour et
 * après la fermeture. L'heure est celle de l'appareil du joueur, là où il est (ADR 0056).
 */
export function closingCountdown(
  state: PlayerState,
  lang: Lang,
  hour: (at: number) => string = (at) =>
    new Date(at).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" }),
): string | null {
  const end = seasonEndsAt(state);
  if (state.now >= end || seasonDay(state, state.now) < SEASON_DAYS) return null;
  return translate(lang, "closing.countdown")
    .replace("{at}", hour(end))
    .replace("{left}", formatCountdown(end - state.now, lang));
}

/**
 * Pourquoi cette lignée : ses familles de gènes les plus fortes, puis la lignée. Par exemple :
 * « Prédation, 5 gènes ; puis Mobilité, 3 gènes → Dromaéosaure » (spécification, partie 7).
 * Restée dans l'eau, la ligne ne nomme pas de lignée.
 */
export function choicesLine(species: ClosedSpecies, lang: Lang): string {
  const genes = species.families
    .map(({ family, genes: count }) =>
      translate(lang, "closing.genes")
        .replace("{family}", translate(lang, `family.${family}.name`))
        .replace("{n}", String(count)),
    )
    .join(translate(lang, "closing.then"));
  const end =
    species.landed && species.lineage !== null
      ? translate(lang, `lineage.${species.lineage}.name`)
      : translate(lang, "museum.aquatic");
  return genes === "" ? end : `${genes} → ${end}`;
}

/**
 * Faut-il redemander le podium ? Oui tant qu'il se compte, ou que le rang de la saison du joueur
 * se compte encore (spécification, partie 4.3, points 7 à 9). Sans réponse, on redemande aussi.
 */
export function podiumPending(reply: PodiumReply | null): boolean {
  if (reply === null || reply.podium === null) return true;
  return reply.mine !== null && (reply.mine.worldRank === null || reply.mine.seasonRank === null);
}
