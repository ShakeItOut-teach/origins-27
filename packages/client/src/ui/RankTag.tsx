import "./TroopGlyph.css";

export function RankTag({ rank }: { readonly rank: number }) {
  return (
    <span className={`troop-rank is-rank-${String(rank)}`} data-testid="troop-rank">
      {rank}
    </span>
  );
}
