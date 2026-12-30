import { MICRO, contestBoard } from "@o27/core";
import type { ContestBoard, PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import { contestCounts, contestNext, contestPlaces, contestWhen } from "../game/contestReward";
import { organismName } from "../game/organismName";
import { CONTEST_ICONS } from "../game/pageIcons";
import { pointEntries } from "../game/pointsLegend";
import { formatAmount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { useLegend } from "../game/useLegend";
import { ContestRewards } from "./ContestRewards";
import { IconLegend, LegendButton } from "./IconLegend";
import { LineIcon } from "./LineIcon";
import { SheetFrame } from "./SheetFrame";
import "./ContestSheet.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onClose: () => void;
}

function score(value: number, lang: Lang): string {
  return formatAmount(value * MICRO, lang);
}

function ContestHead(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly board: ContestBoard;
}) {
  const { state, lang, board } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const legend = useLegend("legendContestPoints", String(board.week));
  const losable = board.theme === "power" || board.theme === "troops";
  return (
    <>
      <div className="contest-head">
        <h3 className="contest-name" data-testid="contest-theme">
          <LineIcon name={CONTEST_ICONS[board.theme]} size={20} />
          {t(`contest.theme.${board.theme}`)}
        </h3>
        <LegendButton legend={legend} label={t("points.about")} testId="contest-legend" />
      </div>
      <IconLegend
        legend={legend}
        label={t("points.about")}
        entries={legend.open ? pointEntries(state, lang, board.theme) : []}
        lead={
          <>
            <p className="contest-middle">{t("contest.text")}</p>
            {losable && <p className="contest-middle">{t("points.lost")}</p>}
            {board.theme === "slain" && <p className="contest-middle">{t("points.slainFoes")}</p>}
          </>
        }
      >
        {legend.open && (
          <>
            <p>{contestNext(lang, board, state.seasonStart)}</p>
            <p>{contestPlaces(lang)}</p>
          </>
        )}
      </IconLegend>
      <p className="sheet-role" data-testid="contest-counts">
        {contestCounts(lang, board.theme)}
      </p>
      <p className="sheet-level" data-testid="contest-left">
        {contestWhen(lang, board, state)}
      </p>
    </>
  );
}

function ContestPage(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly board: ContestBoard;
}) {
  const { state, lang, board } = props;
  const { week, theme, rows, mine } = board;
  const t = (key: TextKey): string => translate(lang, key);
  const started = (rows[0]?.score ?? 0) > 0;
  const [before = "", after = ""] = t("contest.yours")
    .replace("{n}", String(mine.rank))
    .split("{score}");
  return (
    <>
      <ContestHead {...{ state, lang, board }} />
      <p className="sheet-level" data-testid="contest-mine">
        {started ? (
          <>
            {before}
            <strong>+{score(mine.score, lang)}</strong>
            {after}
          </>
        ) : (
          t("ranking.nobody")
        )}
      </p>
      <ContestRewards
        {...{ state, lang, week }}
        rank={mine.score > 0 ? mine.rank : null}
        name={t(`contest.theme.${theme}`)}
      />
      <h3 className="sheet-title">
        {t("contest.top").replace("{n}", String(BALANCE.contest.top))}
      </h3>
      <ol className="rank-list" data-testid="contest-list">
        {rows.map((row) => (
          <li key={row.rank} className={`rank-row${row.me ? " is-me" : ""}`}>
            <span>{started ? row.rank : t("ranking.unranked")}</span>
            <span className="rank-name">
              {row.me ? t("gazette.you") : organismName(lang, row.name)}
            </span>
            <span className="rank-score">+{score(row.score, lang)}</span>
          </li>
        ))}
        {!rows.some((row) => row.me) && (
          <li className="rank-row is-me has-gap" data-testid="contest-me">
            <span>{mine.rank}</span>
            <span className="rank-name">{t("gazette.you")}</span>
            <span className="rank-score">+{score(mine.score, lang)}</span>
          </li>
        )}
      </ol>
    </>
  );
}

export function ContestSheet({ state, lang, onClose }: Props) {
  const board = contestBoard(state);
  return (
    <SheetFrame
      title={translate(lang, "contest.title")}
      testId="contest-sheet"
      closeLabel={translate(lang, "action.close")}
      onClose={onClose}
    >
      {board === null ? (
        <p className="sheet-role" data-testid="contest-rest">
          {translate(lang, "contest.rest")}
        </p>
      ) : (
        <ContestPage {...{ state, lang, board }} />
      )}
    </SheetFrame>
  );
}
