import "./TroopGlyph.css";

interface Props {
  readonly rank: number;
  readonly voice?: string;
  readonly text?: string;
}

export function RankTag({ rank, voice, text }: Props) {
  return (
    <span
      className={`troop-rank is-rank-${String(rank)}`}
      role={voice === undefined ? undefined : "img"}
      aria-label={voice}
      data-testid="troop-rank"
    >
      {text ?? rank}
    </span>
  );
}
