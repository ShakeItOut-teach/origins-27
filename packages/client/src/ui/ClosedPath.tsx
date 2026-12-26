import type { ClosedRank } from "@o27/core";
import { followRankPath, levelPathText } from "../game/rankResearch";
import type { Lang } from "../game/text";
import { GoMark } from "./GoMark";
import { OrganelleGlyph } from "./OrganelleGlyph";
import "./TroopTray.css";

interface Props {
  readonly level: ClosedRank;
  readonly now: number;
  readonly lang: Lang;
  readonly id: string;
  readonly onResearch: () => void;
}

export function ClosedPath({ level, now, lang, id, onResearch }: Props) {
  return (
    <div className="troop-refusal" id={id}>
      <OrganelleGlyph id="reticulum" />
      <button
        type="button"
        className="link-button"
        data-testid={`rank-path-${String(level.rank)}`}
        onClick={() => {
          followRankPath(onResearch);
        }}
      >
        {levelPathText(level, now, lang)}
        <GoMark />
      </button>
    </div>
  );
}
