import type { PlayerState } from "@o27/core";
import { followRankPath, rankPathText } from "../game/rankResearch";
import type { Lang } from "../game/text";
import { OrganelleGlyph } from "./OrganelleGlyph";
import "./RankPath.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Ouvre l'onglet Évoluer, à la rubrique des troupes : là où se recherchent les rangs. */
  readonly onResearch: () => void;
}

/**
 * Au Centrosome, sous les cellules filles qu'on peut faire naître : le chemin du rang suivant,
 * « Rang 3 : recherche au Réticulum » (F-03 : la mécanique est ouverte, ses cellules pas encore ;
 * un refus dit le chemin). Un lien vers la recherche. Rien avant son palier, rien quand tout est
 * acquis.
 */
export function RankPath({ state, lang, onResearch }: Props) {
  const text = rankPathText(state, lang);
  if (text === null) return null;
  return (
    <button
      type="button"
      className="link-button rank-path"
      data-testid="rank-path"
      onClick={() => {
        followRankPath(onResearch);
      }}
    >
      <OrganelleGlyph id="reticulum" />
      {text}
    </button>
  );
}
