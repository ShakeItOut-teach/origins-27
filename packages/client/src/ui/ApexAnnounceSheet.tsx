import type { ApexLineage, TextKey } from "@o27/data";
import { apexFigureSrc } from "../game/apexFigure";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { Dialog } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import "./ApexAnnounce.css";

interface Props {
  readonly lang: Lang;
  /** La lignée qui sortira des eaux. */
  readonly lineage: ApexLineage;
  readonly onClose: () => void;
}

/**
 * La fenêtre qui annonce l'APEX (ADR 0111) : la lignée, sa gravure (ADR 0065) et son nom. Elle
 * se ferme par la croix gravée, Échap ou un toucher sur le voile (G-17). Chargée à la demande
 * (règle F-15) : elle ne sert qu'une fois par saison.
 */
export function ApexAnnounceSheet({ lang, lineage, onClose }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <Dialog
      veilClassName="veil"
      className="note apex-announce"
      testId="apex-announce"
      close={{ label: t("action.close"), onClose }}
      described
    >
      {(titleId, textId) => (
        <>
          <div className="apex-announce-head">
            <h2 id={titleId}>{t("genes.apex.title")}</h2>
            <GlyphClose label={t("action.close")} onClose={onClose} />
          </div>
          <p id={textId}>{t("genes.apex.text")}</p>
          {/* La gravure de la lignée (ADR 0065) : son nom la décrit juste dessous. */}
          <img className="fossil-figure" src={apexFigureSrc(lineage)} alt="" />
          <p
            className="apex-announce-name"
            data-testid="apex-announce-lineage"
            data-lineage={lineage}
          >
            <strong>{t(`lineage.${lineage}.name`)}</strong>
          </p>
          <p>{t(`lineage.${lineage}.text`)}</p>
        </>
      )}
    </Dialog>
  );
}
