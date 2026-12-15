import type { ApexEntry, GazetteNews } from "@o27/core";
import type { ApexLineage, TextKey } from "@o27/data";
import { apexFigureSrc } from "../game/apexFigure";
import { apexName, newsText } from "../game/gazetteText";
import { formatOrdinal, translate } from "../game/text";
import type { Lang } from "../game/text";
import "./GazetteApexes.css";

/** La gravure d'une lignée (ADR 0065), la même que dans sa fiche ; son nom la dit à côté. */
function LineageFigure({ lineage, className }: { lineage: ApexLineage; className: string }) {
  return <img className={className} src={apexFigureSrc(lineage)} alt="" loading="lazy" />;
}

/**
 * La une de la Gazette. Quand une lignée prend pied sur la terre ferme, c'est elle qui fait la
 * une, avec sa gravure (BP-04) ; sinon, la nouvelle du jour seule.
 */
export function GazetteHeadline({
  lang,
  headline,
  land,
}: {
  readonly lang: Lang;
  readonly headline: GazetteNews | null;
  /** Un APEX lit sa Gazette depuis la terre ferme (ADR 0115). */
  readonly land: boolean;
}) {
  const text = headline === null ? translate(lang, "gazette.calm") : newsText(lang, headline, land);
  if (headline?.kind !== "apexLanded") {
    return (
      <p className="gazette-headline" data-testid="gazette-headline">
        {text}
      </p>
    );
  }
  return (
    <div className="gazette-landed" data-lineage={headline.lineage}>
      <LineageFigure lineage={headline.lineage} className="gazette-landed-figure" />
      <p className="gazette-headline" data-testid="gazette-headline">
        {text}
      </p>
    </div>
  );
}

/**
 * Le journal des APEX : « la récompense est l'inscription dans le journal du server » (cahier du
 * 14/12). Chaque lignée sortie des eaux cette saison, du premier arrivé au dernier : sa place, sa
 * gravure, son nom, sa lignée et son jour. Personne encore : une phrase le dit.
 */
export function ApexJournal({
  lang,
  apexes,
}: {
  readonly lang: Lang;
  readonly apexes: readonly ApexEntry[];
}) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <section className="apex-journal" data-testid="gazette-apexes">
      <h3 className="sheet-title">{t("gazette.apexes")}</h3>
      {apexes.length === 0 ? (
        <p className="sheet-level" data-testid="gazette-apexes-none">
          {t("gazette.apexesNone")}
        </p>
      ) : (
        <ol className="apex-journal-list">
          {apexes.map((entry) => (
            <li
              key={`${String(entry.place)}-${entry.name}`}
              className={`apex-journal-row${entry.me ? " is-me" : ""}`}
              data-testid="gazette-apex"
            >
              <span className="apex-journal-place">{formatOrdinal(entry.place, lang)}</span>
              <LineageFigure lineage={entry.lineage} className="apex-journal-figure" />
              <span className="apex-journal-who">
                <span className="apex-journal-name">{apexName(lang, entry)}</span>
                <small>{t(`lineage.${entry.lineage}.name`)}</small>
              </span>
              <span className="apex-journal-day">
                {t("label.day").replace("{n}", String(entry.day))}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
