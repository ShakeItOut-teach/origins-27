/**
 * Le refus qui dit le chemin (ADR 0104) : « Il vous manque : Plasmide 2 ». Le moteur rend la
 * liste de ce qui manque ; ce fichier la dit avec les noms du joueur (mots simples ou savants).
 */
import type { OrganelleNeed } from "@o27/core";
import { translate } from "./text";
import type { Lang } from "./text";

/** Un bâtiment qui manque, nommé avec le niveau qu'il lui faut : « Plasmide 2 ». */
function itemText(lang: Lang, need: OrganelleNeed): string {
  return translate(lang, "refusal.missingItem")
    .replace("{o}", translate(lang, `organelle.${need.organelle}.name`))
    .replace("{n}", String(need.level));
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
