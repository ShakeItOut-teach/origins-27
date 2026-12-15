import type { OrganelleNeed } from "@o27/core";
import { followNeed, missingParts } from "../game/organelle-needs";
import { useOpenOrganelle } from "../game/organelleOpener";
import type { Lang } from "../game/text";
import { OrganelleGlyph } from "./OrganelleGlyph";
import "./MissingBuildings.css";

interface Props {
  readonly lang: Lang;
  /** Ce que le moteur dit qu'il manque (`orderNeeds`, `researchOffer`…), dans l'ordre où le bâtir. */
  readonly missing: readonly OrganelleNeed[];
  /** Ferme ce qui est ouvert avant de montrer la fiche du bâtiment (G-18 : une fiche à la fois). */
  readonly onLeave?: () => void;
  /**
   * Une longue liste (les quatorze organites de l'APEX) : les organites se rangent en colonnes
   * sous la phrase, pour se lire d'un coup d'œil au téléphone.
   */
  readonly columns?: boolean;
}

/**
 * Le refus qui dit le chemin (ADR 0104, G-38) : « Il vous manque : Plasmide 1 », montré avant
 * que le joueur touche le bouton. Chaque bâtiment nommé est un lien qui ouvre sa fiche, sur la
 * page même. Plusieurs bâtiments se suivent : « Paroi 8, Estomac 7 » ; ils passent alors sous
 * « Il vous manque : », sur une ligne à eux, chacun gardant sa virgule quand la ligne se coupe.
 * Rien ne manque : rien.
 */
export function MissingBuildings({ lang, missing, onLeave, columns = false }: Props) {
  const open = useOpenOrganelle();
  const parts = missingParts(lang, missing);
  if (parts === null) return null;
  return (
    <p
      className={`missing-buildings${parts.items.length > 1 ? " is-several" : ""}${columns ? " is-columns" : ""}`}
      data-testid="missing-buildings"
    >
      <span className="missing-buildings-lead">{parts.before}</span>
      {parts.items.map((item, index) => (
        <span key={item.organelle} className="missing-buildings-item">
          <button
            type="button"
            className="link-button missing-buildings-link"
            data-testid={`need-${item.organelle}`}
            onClick={() => {
              followNeed(item.organelle, open, onLeave);
            }}
          >
            <OrganelleGlyph id={item.organelle} />
            {item.text}
          </button>
          {index < parts.items.length - 1 && parts.join}
        </span>
      ))}
      {parts.after}
    </p>
  );
}
