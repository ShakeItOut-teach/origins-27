import type { ReactNode } from "react";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { RankTag } from "./RankTag";

interface Props {
  readonly lang: Lang;
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly controls: string;
  readonly voice: string;
  readonly ranks: readonly number[];
  readonly testId: string;
  readonly children?: ReactNode;
}

export function TroopFold(props: Props) {
  return (
    <button
      type="button"
      className="troop-fold"
      aria-expanded={props.open}
      aria-controls={props.open ? props.controls : undefined}
      data-testid={props.testId}
      onClick={props.onToggle}
    >
      <span className="voice-only">{props.voice}</span>
      {props.children}
      <span className="troop-fold-ranks">
        {props.ranks.map((rank) => (
          <RankTag
            key={rank}
            rank={rank}
            voice={fillText(translate(props.lang, "fact.level"), { n: rank })}
          />
        ))}
      </span>
      <LineIcon name="fold" size={20} className="troop-fold-mark" />
    </button>
  );
}
