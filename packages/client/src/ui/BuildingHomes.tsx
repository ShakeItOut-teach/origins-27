import type { OrganelleId } from "@o27/data";
import { buildingHomes, followHome } from "../game/buildingHomes";
import { rubricGlyph, TAB_GLYPHS } from "../game/glyphs";
import type { Place, TabsContext } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { Glyph } from "./Glyph";
import "./BuildingHomes.css";

interface Props {
  readonly id: OrganelleId;
  readonly lang: Lang;
  /** Le palier et l'alliance du joueur : seuls les onglets ouverts sont proposés. */
  readonly context: TabsContext;
  /** Ferme la fiche et ouvre l'onglet, à la rubrique voulue. */
  readonly onGo: (place: Place) => void;
}

/** L'icône gravée de l'onglet ou de la rubrique : la même que dans la barre des onglets. */
function HomeGlyph({ place }: { readonly place: Place }) {
  const glyph =
    place.rubric === null
      ? { name: `tab-${place.tab}`, layers: TAB_GLYPHS[place.tab] }
      : rubricGlyph(place.rubric, false);
  return (
    <span className="building-homes-glyph" aria-hidden="true">
      <Glyph name={glyph.name} layers={glyph.layers} />
    </span>
  );
}

/**
 * Dans la fiche d'un bâtiment, ce qu'il abrite (ADR 0104) : un lien par onglet qui l'accueille.
 * La cellule devient un autre chemin vers les onglets, qui restent. Rien d'ouvert : rien.
 * Posé sous le rôle, avant le bouton épinglé en bas de la fiche, qui couvrirait ce qui le suit.
 */
export function BuildingHomes({ id, lang, context, onGo }: Props) {
  const homes = buildingHomes(id, context);
  if (homes.length === 0) return null;
  return (
    <div className="building-homes" data-testid="building-homes">
      <h3 className="building-homes-title">{translate(lang, "building.houses")}</h3>
      <div className="building-homes-links">
        {homes.map((home) => (
          <button
            key={home.name}
            type="button"
            className="link-button building-homes-link"
            data-testid={`building-home-${home.place.rubric ?? home.place.tab}`}
            onClick={() => {
              followHome(home.place, onGo);
            }}
          >
            <HomeGlyph place={home.place} />
            {translate(lang, home.name)}
          </button>
        ))}
      </div>
    </div>
  );
}
