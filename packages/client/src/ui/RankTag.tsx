import "./TroopGlyph.css";

export function RankTag({ rank, voice }: { readonly rank: number; readonly voice?: string }) {
  return (
    <span
      className={`troop-rank is-rank-${String(rank)}`}
      role={voice === undefined ? undefined : "img"}
      aria-label={voice}
      data-testid="troop-rank"
    >
      {rank}
    </span>
  );
}
