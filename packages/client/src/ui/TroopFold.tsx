import type { ReactNode } from "react";
import { LineIcon } from "./LineIcon";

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
          <span key={rank} className={`troop-rank is-rank-${String(rank)}`}>
            {rank}
          </span>
        ))}
      </span>
      <LineIcon name="next" size={20} className="troop-fold-mark" />
    </button>
  );
}
