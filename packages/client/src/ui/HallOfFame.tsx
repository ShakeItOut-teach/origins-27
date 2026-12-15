import type { FameApex, HallOfFameLine } from "@o27/core";
import type { TextKey } from "@o27/data";
import { apexLine, pointsText, seasonDate } from "../game/tournament-text";
import { fillText } from "../game/researchTree";
import { formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ApexEngraving } from "./ApexEngraving";
import "./HallOfFame.css";

type FameWorld = Omit<HallOfFameLine, "seasonStart">;

/** Un APEX du Hall of Fame : son espèce, sa lignée et ses points. */
function FameMember({ lang, apex }: { readonly lang: Lang; readonly apex: FameApex }) {
  return (
    <li className="fame-member">
      <ApexEngraving lineage={apex.lineage} size="small" />
      <span className="fame-who">
        <span className="fame-name">{apex.name}</span>
        <small>{apexLine(lang, apex)}</small>
      </span>
    </li>
  );
}

/**
 * Un monde au Hall of Fame (ADR 0111, 25A) : l'alliance gagnante et ses APEX, puis le meilleur
 * APEX avec la gravure de sa lignée. Aucune alliance : une phrase le dit. Le même dessin sur
 * l'écran de fermeture et dans la Gazette.
 */
export function FameWorldView({ lang, fame }: { readonly lang: Lang; readonly fame: FameWorld }) {
  const t = (key: TextKey): string => translate(lang, key);
  const { winner, champion } = fame;
  return (
    <div className="fame-world" data-testid="fame-world">
      {winner === null ? (
        <p className="fame-none" data-testid="fame-no-winner">
          {fillText(t("tournament.noWinner"), { world: fame.world })}
        </p>
      ) : (
        <div className="fame-winner" data-testid="fame-winner">
          <p className="fame-label">{t("tournament.winner")}</p>
          <p className="fame-banner">{t(`banner.${winner.banner}.name`)}</p>
          <p className="fame-score">
            {fillText(t("tournament.winnerScore"), {
              points: pointsText(lang, winner.points),
              apexes: formatCount(winner.apexes, lang),
            })}
          </p>
          <ol className="fame-members">
            {winner.members.map((apex) => (
              <FameMember key={`${String(apex.rank)}-${apex.name}`} lang={lang} apex={apex} />
            ))}
          </ol>
        </div>
      )}
      {champion !== null && (
        <div className="fame-champion" data-testid="fame-champion">
          <ApexEngraving lineage={champion.lineage} size="large" />
          <div>
            <p className="fame-label">{t("tournament.champion")}</p>
            <p className="fame-name">{champion.name}</p>
            <p className="fame-score">{apexLine(lang, champion)}</p>
            <p className="fame-score">
              {champion.banner === null
                ? t("tournament.unaligned")
                : t(`banner.${champion.banner}.name`)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * La rubrique « Hall of Fame » de la Gazette (spécification du tournoi, partie 11) : chaque monde
 * des saisons passées, la dernière saison en tête, tel que la foule l'apporte. Vide, la rubrique
 * n'existe pas (règle F-03).
 */
export function HallOfFame({
  lang,
  lines,
}: {
  readonly lang: Lang;
  readonly lines: readonly HallOfFameLine[];
}) {
  if (lines.length === 0) return null;
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <section className="fame" data-testid="gazette-fame">
      <h3 className="sheet-title">{t("fame.title")}</h3>
      <ol className="fame-list">
        {lines.map((line) => (
          <li key={`${String(line.seasonStart)}-${String(line.world)}`} className="fame-line">
            <p className="fame-season">
              {fillText(t("fame.season"), {
                date: seasonDate(lang, line.seasonStart),
                world: line.world,
              })}
            </p>
            <FameWorldView lang={lang} fame={line} />
          </li>
        ))}
      </ol>
    </section>
  );
}
