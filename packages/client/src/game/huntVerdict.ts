/** L'issue d'une chasse, annoncée avant l'envoi. */
import { huntForce, huntWins } from "@o27/core";
import type { PreyKind, TroopId } from "@o27/data";
import { fillText } from "./researchTree";
import { formatCount, translate } from "./text";
import type { Lang } from "./text";

/**
 * « victoire (8 contre 4) » ou « défaite (4 contre 4) ». Aucun hasard : la plus forte des deux
 * forces gagne, une égalité est perdue, et toucher la proie double la force du groupe.
 */
export function huntVerdict(
  lang: Lang,
  party: Readonly<Record<TroopId, number>>,
  kind: PreyKind,
  prey: number,
  struck: boolean,
): string {
  const force = huntForce(party, kind, struck);
  const key = huntWins(force, prey) ? "hunt.verdict.win" : "hunt.verdict.lose";
  return fillText(translate(lang, key), {
    a: formatCount(force, lang),
    b: formatCount(prey, lang),
  });
}
