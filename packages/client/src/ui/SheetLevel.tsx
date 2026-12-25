import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import "./FactLevel.css";
import "./SheetFacts.css";

/**
 * Le niveau d'un organite dans sa fiche (G-06, G-60) : une étiquette en pilule, le chiffre en Plex
 * Mono, sans le mot ; « Niveau 5 » est dit aux lecteurs d'écran.
 */
export function SheetLevel({
  lang,
  level,
  testId = "sheet-level",
}: {
  readonly lang: Lang;
  readonly level: number;
  readonly testId?: string;
}) {
  return (
    <span
      className="fact-level"
      role="img"
      aria-label={fillText(translate(lang, "fact.level"), { n: level })}
      data-testid={testId}
    >
      {level}
    </span>
  );
}
