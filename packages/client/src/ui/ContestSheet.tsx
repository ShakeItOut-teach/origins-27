import { MICRO, contestBoard, contestPays } from "@o27/core";
import type { ContestBoard, PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import { contestNext, contestNumber, contestPlaces } from "../game/contestReward";
import { organismName } from "../game/organismName";
import { RANKING_ICONS } from "../game/pageIcons";
import { pointEntries } from "../game/pointsLegend";
import { formatAmount, formatCountdown, translate } from "../game/text";
import type { Lang } from "../game/text";
import { useLegend } from "../game/useLegend";
import { ContestRewards } from "./ContestRewards";
import { IconLegend, LegendButton } from "./IconLegend";
import { LineIcon } from "./LineIcon";
import { SheetFrame } from "./SheetFrame";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onClose: () => void;
}

/** Un score de concours : le butin se compte en ressources, le reste en points. */
function score(value: number, lang: Lang): string {
  return formatAmount(value * MICRO, lang);
}

function ContestHead(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly board: ContestBoard;
  readonly pays: boolean;
}) {
  const { state, lang, board, pays } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const legend = useLegend("legendContestPoints", String(board.week));
  const next = contestNext(lang, board);
  return (
    <>
      <div className="contest-head">
        <h3 className="contest-name" data-testid="contest-theme">
          <LineIcon name={RANKING_ICONS[board.theme]} />
          {t(`contest.theme.${board.theme}`)}
        </h3>
        <LegendButton legend={legend} label={t("legend.open")} testId="contest-legend" />
      </div>
      <IconLegend
        legend={legend}
        label={t("legend.title")}
        entries={legend.open ? pointEntries(state, lang, board.theme) : []}
        lead={<p className="contest-middle">{t("contest.text")}</p>}
      >
        {next !== null && <p>{next}</p>}
        {pays && <p>{contestPlaces(lang)}</p>}
      </IconLegend>
      <p className="sheet-role" data-testid="contest-counts">
        {t(`contest.counts.${board.theme}`)}
      </p>
      <p className="sheet-building" data-testid="contest-left">
        {contestNumber(lang, board.week)} · {t("label.endsIn")}{" "}
        {formatCountdown(board.endsAt - state.now, lang)}
      </p>
    </>
  );
}

/**
 * Le concours de la semaine : ce que l'on mesure, le temps qu'il reste, la place du joueur,
 * les récompenses par rang et les cinquante premiers.
 */
export function ContestSheet({ state, lang, onClose }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const board = contestBoard(state);
  const pays = contestPays(state);
  const rules = BALANCE.contest;
  return (
    <SheetFrame
      title={t("contest.title")}
      testId="contest-sheet"
      closeLabel={t("action.close")}
      onClose={onClose}
    >
      {board !== null && (
        <>
          <ContestHead {...{ state, lang, board, pays }} />
          <p className="sheet-level" data-testid="contest-mine">
            {t("contest.yours")} : <strong>+{score(board.mine.score, lang)}</strong> ·{" "}
            {t("contest.rank").replace("{n}", String(board.mine.rank))}
          </p>
        </>
      )}

      {pays ? (
        <ContestRewards
          {...{ state, lang }}
          rank={board?.mine.rank ?? null}
          name={board === null ? null : t(`contest.theme.${board.theme}`)}
        />
      ) : (
        <p className="sheet-role">{t("contest.unpaid")}</p>
      )}

      {board !== null && (
        <>
          <h3 className="sheet-title">{t("contest.top").replace("{n}", String(rules.top))}</h3>
          <ol className="rank-list" data-testid="contest-list">
            {board.rows.map((row) => (
              <li key={row.rank} className={`rank-row${row.me ? " is-me" : ""}`}>
                <span>{row.rank}</span>
                <span className="rank-name">
                  {row.me ? t("gazette.you") : organismName(lang, row.name)}
                </span>
                <span className="rank-score">+{score(row.score, lang)}</span>
              </li>
            ))}
            {!board.rows.some((row) => row.me) && (
              <li className="rank-row is-me has-gap" data-testid="contest-me">
                <span>{board.mine.rank}</span>
                <span className="rank-name">{t("gazette.you")}</span>
                <span className="rank-score">+{score(board.mine.score, lang)}</span>
              </li>
            )}
          </ol>
        </>
      )}
    </SheetFrame>
  );
}
