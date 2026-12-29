import { bannerRelation } from "@o27/core";
import type { PlayerState, RankRow } from "@o27/core";
import { noteGesture } from "../game/gestures";
import { organismName } from "../game/organismName";
import { rowLook } from "../game/playerLook";
import { formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { PlayerFace } from "./PlayerFace";
import { RelationMark } from "./RelationMark";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly row: RankRow;
  readonly gap: boolean;
  readonly onOpen: (slot: number) => void;
}

function Cells({ state, lang, row }: Pick<Props, "state" | "lang" | "row">) {
  return (
    <>
      <span className="rank-place">{row.rank}</span>
      <span className="rank-face">
        <PlayerFace look={rowLook(state, row)} size="icon" />
      </span>
      <span className="rank-name">
        <RelationMark relation={bannerRelation(state, row.banner)} lang={lang} />
        {row.me ? translate(lang, "label.you") : organismName(lang, row.name)}
      </span>
      <span className="rank-score">{formatCount(row.score, lang)}</span>
    </>
  );
}

export function RankLine({ state, lang, row, gap, onOpen }: Props) {
  const look = `rank-row rank-line${row.me ? " is-me" : ""}${gap ? " has-gap" : ""}`;
  const cells = <Cells {...{ state, lang, row }} />;
  if (row.me) {
    return (
      <li className={look} data-testid="ranking-me" data-rank={row.rank}>
        {cells}
      </li>
    );
  }
  return (
    <li data-rank={row.rank}>
      <button
        type="button"
        className={look}
        data-testid="ranking-open"
        onClick={() => {
          noteGesture("playerOpen");
          onOpen(row.slot);
        }}
      >
        {cells}
      </button>
    </li>
  );
}
