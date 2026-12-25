import type { CheatMeasuresRead, CheatSanctionRead } from "@o27/data";
import { measuresLine, sanctionLine } from "../game/cheat-judge";
import { guardScreenText } from "../game/guardText";
import type { Lang } from "../game/text";

interface Props {
  readonly sanctions: readonly CheatSanctionRead[] | undefined;
  readonly measures: CheatMeasuresRead | undefined;
  readonly lang: Lang;
}

/**
 * Les sanctions de la saison et ses mesures, dans l'onglet « Triche » (tâche R-142d2 ;
 * spécification R-142, partie 6.1 ; règle C-17) : qui, quoi, quand, par qui, et l'état. Rien
 * d'un serveur d'avant, qui ne les envoie pas.
 */
export function CheatSanctions({ sanctions, measures, lang }: Props) {
  if (sanctions === undefined && measures === undefined) return null;
  return (
    <section
      className="cheat-report"
      aria-labelledby="cheat-sanctions"
      data-testid="cheat-sanctions"
    >
      <h3 className="sheet-title" id="cheat-sanctions">
        {guardScreenText(lang, "cheat.sanctions")}
      </h3>
      {sanctions !== undefined && sanctions.length === 0 && (
        <p className="account-note">{guardScreenText(lang, "cheat.sanctions.empty")}</p>
      )}
      {sanctions !== undefined && sanctions.length > 0 && (
        <ul className="cheat-accounts">
          {sanctions.map((sanction) => (
            <li key={sanction.id} data-testid="cheat-sanction">
              {sanctionLine(sanction, lang)}
            </li>
          ))}
        </ul>
      )}
      {measures !== undefined && (
        <>
          <h4 className="sheet-title">{guardScreenText(lang, "cheat.measures")}</h4>
          <p className="account-note" data-testid="cheat-measures">
            {measuresLine(measures, lang)}
          </p>
        </>
      )}
    </section>
  );
}
