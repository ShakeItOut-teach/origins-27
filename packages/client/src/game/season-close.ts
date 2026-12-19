/**
 * La fermeture de la saison à l'écran (R-139, tâche A5 ; spécification fin de saison, parties 4
 * et 7) : le compte à rebours du dernier jour, et les lignes qui disent une espèce du podium.
 * Chaque ligne est une seule phrase à trous de `data` (règle F-07).
 */
import { seasonDay, seasonEndsAt, seasonOver } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { SEASON_DAYS, zoneNameKey } from "@o27/data";
import { ORGANELLE_IDS, RETIRED_ORGANELLES } from "@o27/data";
import type { ApexLineage, BannerId, OrganelleId } from "@o27/data";
import type { ClosedSpecies, PodiumBanner, PodiumReply } from "./podium";
import { formatCountdown, translate } from "./text";
import { isVisible } from "./unlock";
import type { Lang } from "./text";

/** La saison est close : plus aucune action, l'écran de fermeture prend la place du jeu. */
export function seasonClosed(state: PlayerState): boolean {
  return seasonOver(state, state.now);
}

/**
 * Le dernier jour, l'heure exacte de la fermeture et le temps qui reste ; `null` avant ce jour et
 * après la fermeture. L'heure est dite à l'heure de l'appareil du joueur : proposition, pas de
 * lui. L'ADR 0056 (section 3) n'a pas encore de décision ; c'est sa « lecture 2 », à lui faire
 * confirmer, et la fermeture reste le même instant pour tous.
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
  if (genes === "") return end;
  return translate(lang, "closing.choices").replace("{genes}", genes).replace("{lineage}", end);
}

/**
 * Les organites dont la cellule figée montre le niveau : ceux qui sont construits, et seulement si
 * le joueur a vu les emplacements en jeu (règle F-03 : ce qui n'est pas débloqué n'est pas rendu).
 */
export function frozenLevels(state: PlayerState): readonly OrganelleId[] {
  if (!isVisible("buildSlots", state.tier)) return [];
  // Un organite retiré (ADR 0135) ne se montre plus, même déjà bâti.
  return ORGANELLE_IDS.filter((id) => state.organelles[id] > 0 && !RETIRED_ORGANELLES.includes(id));
}

/** L'étiquette du niveau d'un organite figé : le chiffre seul, « Niv. 3 » pour le Noyau, comme en jeu. */
export function levelTag(id: OrganelleId, level: number, lang: Lang): string {
  if (id !== "nucleus") return String(level);
  return translate(lang, "closing.levelTag").replace("{n}", String(level));
}

/** Ce que dit le lecteur d'écran d'un organite figé : son nom et son niveau. */
export function organelleLevel(id: OrganelleId, level: number, lang: Lang): string {
  return translate(lang, "closing.organelleLevel")
    .replace("{organelle}", translate(lang, `organelle.${id}.name`))
    .replace("{n}", String(level));
}

/** Le monde d'une espèce, et sa bannière si elle en a une. */
export function worldLine(world: number, banner: BannerId | null, lang: Lang): string {
  if (banner === null) return translate(lang, "closing.world").replace("{n}", String(world));
  return translate(lang, "closing.worldBanner")
    .replace("{n}", String(world))
    .replace("{banner}", translate(lang, `banner.${banner}.name`));
}

/** La zone, le Noyau, et le jour de la sortie des eaux s'il y en a eu une. */
export function speciesDetails(species: ClosedSpecies, lang: Lang): string {
  const key = species.landedDay === null ? "closing.details" : "closing.detailsLanded";
  return translate(lang, key)
    .replace("{zone}", translate(lang, zoneNameKey(species.zone)))
    .replace("{n}", String(species.nucleus))
    .replace("{day}", String(species.landedDay ?? 0));
}

/** Une alliance du podium : son monde, ses espèces humaines, sa lignée la plus fréquente. */
export function bannerLine(banner: PodiumBanner, lang: Lang): string {
  const key = banner.lineage === null ? "closing.bannerHumans" : "closing.bannerHumansLineage";
  const lineage = banner.lineage === null ? "" : translate(lang, `lineage.${banner.lineage}.name`);
  return translate(lang, key)
    .replace("{n}", String(banner.world))
    .replace("{humans}", String(banner.humans))
    .replace("{lineage}", lineage);
}

/** La place d'un APEX : sa lignée, et les cellules adverses qu'il a détruites. */
export function apexPlace(lineage: ApexLineage, kills: number, lang: Lang): string {
  return translate(lang, "closing.apexPlace")
    .replace("{lineage}", translate(lang, `lineage.${lineage}.name`))
    .replace("{n}", String(kills));
}

/**
 * Faut-il redemander le podium ? Oui tant qu'il se compte, ou que le rang de la saison du joueur
 * se compte encore (spécification, partie 4.3, points 7 à 9). Sans réponse, on redemande aussi.
 */
export function podiumPending(reply: PodiumReply | null): boolean {
  if (reply === null || reply.podium === null) return true;
  return reply.mine !== null && (reply.mine.worldRank === null || reply.mine.seasonRank === null);
}
