import type { ReactNode } from "react";
import { LineIcon } from "./LineIcon";
import { RankTag } from "./RankTag";

interface Props {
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
      aria-controls={props.controls}
      aria-label={props.voice}
      data-testid={props.testId}
      onClick={props.onToggle}
    >
      {props.children}
      <span className="troop-fold-ranks">
        {props.ranks.map((rank) => (
          <RankTag key={rank} rank={rank} />
        ))}
      </span>
      <LineIcon name="next" size={20} className="troop-fold-mark" />
    </button>
  );
}
