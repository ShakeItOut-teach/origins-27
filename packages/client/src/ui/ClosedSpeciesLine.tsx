import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import { apexFigureSrc } from "../game/apexFigure";
import type { ClosedSpecies } from "../game/podium";
import { choicesLine, speciesDetails, worldLine } from "../game/season-close";
import type { Lang } from "../game/text";

type Text = (key: TextKey) => string;

export function ClosedSpeciesLine({
  t,
  lang,
  species,
  world,
  place,
}: {
  readonly t: Text;
  readonly lang: Lang;
  readonly species: ClosedSpecies;
  readonly world: number;
  readonly place: string;
}) {
  return (
    <li className="closing-line" data-testid="closing-species">
      {species.landed && species.lineage !== null && (
        <img className="fossil-figure" src={apexFigureSrc(species.lineage)} alt="" loading="lazy" />
      )}
      {place !== "" && <p className="closing-place">{place}</p>}
      <p className="species-name closing-name">{species.name}</p>
      <p>{worldLine(world, species.banner, lang)}</p>
      <p className="closing-choices">{choicesLine(species, lang)}</p>
      {species.mutations.length > 0 && (
        <ul className="closing-mutations">
          {species.mutations.map((id) => (
            <li key={id}>
              {t(`mutation.${id}.name`)}{" "}
              <small>{t(`family.${BALANCE.mutations[id].family}.name`)}</small>
            </li>
          ))}
        </ul>
      )}
      <p className="closing-caption">{speciesDetails(species, lang)}</p>
    </li>
  );
}
