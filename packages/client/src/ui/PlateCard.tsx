import type { MuseumPlate } from "@o27/core";
import { plateLines } from "../game/plate";
import type { Lang } from "../game/text";

/** Une planche du Muséum : la figure de la lignée, le nom de l'espèce, son rang et son histoire. */
export function PlateCard({ plate, lang }: { readonly plate: MuseumPlate; readonly lang: Lang }) {
  const lines = plateLines(plate, lang);
  return (
    <aside className="fossil" data-testid="museum-plate">
      {lines.figure !== null && (
        <img
          className="fossil-figure"
          src={`/planches/${lines.figure}.svg`}
          alt=""
          loading="lazy"
        />
      )}
      <p className="species-name">{plate.name}</p>
      <p>{lines.rank}</p>
      {lines.cousin !== null && <p>{lines.cousin}</p>}
      {lines.lineage !== null && <p>{lines.lineage}</p>}
      {lines.survivor !== null && <p>{lines.survivor}</p>}
    </aside>
  );
}
