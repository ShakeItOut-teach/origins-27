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
  /** Peu de place (un bloc collé) : les `limit` premiers nommés, puis « et n autres ». */
  readonly limit?: number;
  /** « et n autres » devient un lien qui mène à la liste complète, ailleurs sur la page. */
  readonly onMore?: () => void;
  /** Pour qu'un « et n autres » puisse mener ici. */
  readonly id?: string;
}

/**
 * Le refus qui dit le chemin (ADR 0104, G-38) : « Il vous manque : Plasmide 1 », montré avant
 * que le joueur touche le bouton. Chaque bâtiment nommé est un lien qui ouvre sa fiche, sur la
 * page même. Plusieurs bâtiments se suivent : « Paroi 8, Estomac 7 » ; ils passent alors sous
 * « Il vous manque : », sur une ligne à eux, chacun gardant sa virgule quand la ligne se coupe.
 * Une longue liste dans peu de place : les premiers, puis « et 12 autres », un lien vers la liste
 * complète quand la page en a une. Rien ne manque : rien.
 */
export function MissingBuildings(props: Props) {
  const { lang, missing, onLeave, columns = false, onMore } = props;
  const open = useOpenOrganelle();
  const parts = missingParts(lang, missing, props.limit);
  if (parts === null) return null;
  // Dans peu de place (`limit`), la phrase reste sur la ligne des bâtiments : une rangée de moins.
  const several = props.limit === undefined && parts.items.length > 1;
  return (
    <p
      id={props.id}
      className={`missing-buildings${several ? " is-several" : ""}${columns ? " is-columns" : ""}`}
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
      {/* L'espace d'avant se lit à voix haute ; à l'écran, l'écart de la rangée le donne. */}
      {parts.more !== null &&
        (onMore === undefined ? (
          <span className="missing-buildings-more"> {parts.more}</span>
        ) : (
          <button
            type="button"
            className="link-button missing-buildings-more"
            data-testid="missing-more"
            onClick={onMore}
          >
            {" "}
            {parts.more}
          </button>
        ))}
      {parts.after}
    </p>
  );
}
