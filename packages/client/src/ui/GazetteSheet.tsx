import { MICRO, gazette, hallOfFame, onLand } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { FOSSIL_AGES, SEASON_DAYS } from "@o27/data";
import type { TextKey } from "@o27/data";
import { useState } from "react";
import { DISCORD_URL } from "../game/config";
import { familiesText, gazetteText, newsText, rowName } from "../game/gazetteText";
import { formatAmount, formatCount, translate } from "../game/text";
import { isVisible } from "../game/unlock";
import type { Lang } from "../game/text";
import { bannerLabel } from "../game/banner";
import { ApexJournal, GazetteHeadline } from "./GazetteApexes";
import "./GazetteSheet.css";
import { HallOfFame } from "./HallOfFame";
import { SheetFrame } from "./SheetFrame";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onClose: () => void;
}

/** La Gazette de l'océan : la nouvelle du jour, les plus forts, la journée du joueur, un fossile. */
export function GazetteSheet({ state, lang, onClose }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const paper = gazette(state);
  // Le journal des APEX n'existe qu'avec la course (règle F-03).
  const apexes = isVisible("apexRace", state.tier);
  const [copied, setCopied] = useState(false);
  const copy = (): void => {
    const text = gazetteText(lang, apexes ? paper : { ...paper, apexes: [] });
    // Le presse-papiers n'existe pas partout (vieux navigateurs, pages non sécurisées).
    const clipboard = navigator.clipboard as Clipboard | undefined;
    if (clipboard === undefined) return;
    void clipboard.writeText(text).then(
      () => {
        setCopied(true);
      },
      () => {
        setCopied(false);
      },
    );
  };
  return (
    <SheetFrame
      title={t("label.gazette")}
      testId="gazette-sheet"
      closeLabel={t("action.close")}
      onClose={onClose}
    >
      <p className="gazette-kicker" data-testid="gazette-day">
        {t("gazette.kicker")
          .replace("{day}", String(Math.min(paper.day, SEASON_DAYS)))
          .replace("{total}", String(SEASON_DAYS))}
      </p>
      <GazetteHeadline lang={lang} headline={paper.headline} land={onLand(state)} />
      <p className="sheet-role" data-testid="gazette-left">
        {paper.daysLeft > 0
          ? t("gazette.daysLeft").replace("{n}", String(paper.daysLeft))
          : t("gazette.over")}
      </p>

      <div className="gazette-columns">
        <section>
          <h3>{t("gazette.top")}</h3>
          <ol className="gazette-top" data-testid="gazette-top">
            {paper.top.map((row) => (
              <li key={row.rank} className={row.me ? "is-me" : undefined}>
                <span>{rowName(lang, row)}</span>
                <small>{formatCount(row.score, lang)}</small>
              </li>
            ))}
          </ol>
        </section>
        <section>
          {paper.leading !== null && (
            <>
              <h3>{t("gazette.leading")}</h3>
              <p data-testid="gazette-alliance">
                <strong>{bannerLabel(lang, paper.leading.banner)}</strong>
                <small>
                  {" "}
                  {paper.leading.members} {t("label.members")}
                </small>
              </p>
            </>
          )}
          {paper.raider !== null && (
            <>
              <h3>{t("gazette.raider")}</h3>
              <p data-testid="gazette-raider">
                <strong>{rowName(lang, paper.raider)}</strong>
                <small>
                  {" "}
                  {formatAmount(paper.raider.score * MICRO, lang)} {t("gazette.looted")}
                </small>
              </p>
            </>
          )}
        </section>
      </div>

      {apexes && <ApexJournal lang={lang} apexes={paper.apexes} />}
      <HallOfFame lang={lang} lines={hallOfFame(state)} />

      <h3 className="sheet-title">{t("gazette.yourDay")}</h3>
      <p className="sheet-level" data-testid="gazette-mine">
        {t("gazette.rank")} <strong>{paper.rank}</strong> ·{" "}
        {t(`league.${String(paper.league)}.name` as TextKey)} · {paper.wins} {t("gazette.wins")},{" "}
        {paper.losses} {t("gazette.losses")}
      </p>

      {paper.briefs.length > 0 && (
        <>
          <h3 className="sheet-title">{t("gazette.briefs")}</h3>
          <ul className="gazette-briefs" data-testid="gazette-briefs">
            {paper.briefs.map((news, index) => (
              <li key={`${news.kind}-${String(index)}`}>{newsText(lang, news, onLand(state))}</li>
            ))}
          </ul>
        </>
      )}

      {paper.families !== null && isVisible("genome", state.tier) && (
        <>
          <h3 className="sheet-title">{t("gazette.families")}</h3>
          <p className="sheet-role" data-testid="gazette-families">
            {familiesText(lang, paper.families)}
          </p>
        </>
      )}

      <aside className="fossil" data-testid="gazette-fossil" data-fossil={paper.fossil}>
        <p className="gazette-kicker">{t("gazette.fossil")}</p>
        <p>
          <strong>{t(`fossil.${paper.fossil}.name`)}</strong>
          <small> · {t("gazette.ago").replace("{n}", String(FOSSIL_AGES[paper.fossil]))}</small>
        </p>
        <p>{t(`fossil.${paper.fossil}.fact`)}</p>
      </aside>

      <div className="alliance-acts">
        <button
          type="button"
          className="button button-small"
          data-testid="gazette-copy"
          onClick={copy}
        >
          {copied ? t("gazette.copied") : t("gazette.copy")}
        </button>
        <a
          className="button button-small button-quiet"
          href={DISCORD_URL}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="gazette-discord"
        >
          {t("gazette.discord")}
        </a>
      </div>
    </SheetFrame>
  );
}
