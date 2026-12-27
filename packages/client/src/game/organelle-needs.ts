/**
 * Le refus qui dit le chemin (ADR 0104) : « Il vous manque : Plasmide 2 ». Le moteur rend la
 * liste de ce qui manque ; ce fichier la dit avec les noms du joueur (mots simples ou savants).
 */
import type { EvolutionNeed, OrganelleNeed } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { noteGesture } from "./gestures";
import { translate } from "./text";
import type { Lang } from "./text";

/** Un bâtiment qui manque, nommé avec le niveau qu'il lui faut : « Plasmide 2 ». */
function itemText(lang: Lang, need: OrganelleNeed): string {
  return translate(lang, "refusal.missingItem")
    .replace("{o}", translate(lang, `organelle.${need.organelle}.name`))
    .replace("{n}", String(need.level));
}

export function missingEvolution(
  lang: Lang,
  need: EvolutionNeed,
): { readonly before: string; readonly item: string; readonly after: string } {
  const [before = "", after = ""] = translate(lang, "refusal.missing").split("{list}");
  const item = translate(lang, "refusal.missingItem")
    .replace("{o}", translate(lang, `evolution.${need.evolution}.name`))
    .replace("{n}", String(need.level));
  return { before, item, after };
}

/** La phrase du refus, ou `null` s'il ne manque rien. */
export function missingText(lang: Lang, missing: readonly OrganelleNeed[]): string | null {
  if (missing.length === 0) return null;
  const items = missing.map((need) => itemText(lang, need));
  return translate(lang, "refusal.missing").replace(
    "{list}",
    items.join(translate(lang, "refusal.missingJoin")),
  );
}

/**
 * La même phrase, en morceaux, pour l'écran : chaque bâtiment y devient un lien vers sa fiche.
 * Le texte d'avant et d'après la liste vient de la même phrase traduite (règle F-07).
 */
export interface MissingParts {
  readonly before: string;
  readonly items: readonly { readonly organelle: OrganelleId; readonly text: string }[];
  readonly join: string;
  readonly after: string;
  /** Ceux qui ne tiennent pas dans la place, comptés : « et 12 autres » ; `null` si tout tient. */
  readonly more: string | null;
}

/**
 * `limit` : au plus autant de bâtiments nommés, les premiers (le moteur les range dans l'ordre
 * où les bâtir) ; les autres sont comptés dans `more`.
 */
export function missingParts(
  lang: Lang,
  missing: readonly OrganelleNeed[],
  limit: number = missing.length,
): MissingParts | null {
  if (missing.length === 0) return null;
  const [before = "", after = ""] = translate(lang, "refusal.missing").split("{list}");
  const shown = missing.slice(0, Math.max(1, limit));
  const hidden = missing.length - shown.length;
  return {
    before,
    items: shown.map((need) => ({ organelle: need.organelle, text: itemText(lang, need) })),
    join: translate(lang, "refusal.missingJoin"),
    after,
    more:
      hidden === 0
        ? null
        : hidden === 1
          ? translate(lang, "refusal.missingMoreOne")
          : translate(lang, "refusal.missingMore").replace("{n}", String(hidden)),
  };
}

export function followNeed(organelle: OrganelleId, open: (id: OrganelleId) => void): void {
  noteGesture("missingBuildingLink");
  open(organelle);
}
