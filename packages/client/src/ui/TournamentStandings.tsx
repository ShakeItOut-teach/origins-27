import type { TextKey } from "@o27/data";
import { useState } from "react";
import { organismName } from "../game/organismName";
import { firstStandings, pointsText, standingCaption, wonText } from "../game/tournament-text";
import type { BannerRow, StandingRow } from "../game/tournament";
import { fillText, formatCount, formatOrdinal, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ApexUnitIcon } from "./ApexUnitIcon";

type Text = (key: TextKey) => string;

/** Les alliances du monde, par leurs points : la somme de leurs APEX humains. */
export function TournamentBanners({
  lang,
  banners,
}: {
  readonly lang: Lang;
  readonly banners: readonly BannerRow[];
}) {
  const t: Text = (key) => translate(lang, key);
  if (banners.length === 0) return null;
  return (
    <section data-testid="tournament-banners">
      <h3 className="sheet-title">{t("tournament.banners")}</h3>
      <ol className="tournament-list">
        {banners.map((row) => (
          <li key={row.banner} className="tournament-row">
            <span className="tournament-place">{formatOrdinal(row.rank, lang)}</span>
            <span className="tournament-who">
              <span className="tournament-name">{t(`banner.${row.banner}.name`)}</span>
              <small>
                {fillText(t("tournament.winnerScore"), {
                  points: pointsText(lang, row.points),
                  apexes: formatCount(row.apexes, lang),
                })}
              </small>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * Les APEX du monde, du premier au dernier : la place, le nom, la lignée et l'alliance, les points.
 * Les premiers d'abord, et le joueur toujours (sa ligne dit « Vous », pas seulement sa couleur,
 * G-57) ; les autres d'un toucher.
 */
export function TournamentStandings({
  lang,
  world,
  standings,
  me,
}: {
  readonly lang: Lang;
  readonly world: number;
  readonly standings: readonly StandingRow[];
  readonly me: StandingRow | null;
}) {
  const t: Text = (key) => translate(lang, key);
  const [all, setAll] = useState(false);
  const shown = all ? standings : firstStandings(standings, me);
  return (
    <section data-testid="tournament-standings">
      <h3 className="sheet-title">{fillText(t("tournament.standings"), { world })}</h3>
      <ol className="tournament-list">
        {shown.map((row) => {
          const isMe = row.slot === me?.slot;
          return (
            <li
              key={row.slot}
              className={`tournament-row is-apex${isMe ? " is-me" : ""}`}
              data-testid="tournament-standing"
            >
              <span className="tournament-place">{formatOrdinal(row.rank, lang)}</span>
              <ApexUnitIcon lineage={row.lineage} size={24} />
              <span className="tournament-who">
                <span className="tournament-name">
                  {isMe ? t("gazette.you") : organismName(lang, row.name)}
                </span>
                <small>{standingCaption(lang, row)}</small>
              </span>
              <span className="tournament-points">
                {pointsText(lang, row.points)}
                <small>{wonText(lang, row.won)}</small>
              </span>
            </li>
          );
        })}
      </ol>
      {!all && standings.length > shown.length && (
        <button
          type="button"
          className="link-button tournament-more"
          onClick={() => {
            setAll(true);
          }}
        >
          {fillText(t("tournament.showAll"), { n: formatCount(standings.length, lang) })}
        </button>
      )}
    </section>
  );
}
