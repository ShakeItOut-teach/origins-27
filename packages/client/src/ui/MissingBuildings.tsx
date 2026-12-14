import type { OrganelleNeed } from "@o27/core";
import { Fragment } from "react";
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
}

/**
 * Le refus qui dit le chemin (ADR 0104, G-38) : « Il vous manque : Plasmide 1 », montré avant
 * que le joueur touche le bouton. Chaque bâtiment nommé est un lien qui ouvre sa fiche, sur la
 * page même. Plusieurs bâtiments se suivent : « Paroi 8, Estomac 7 ». Rien ne manque : rien.
 */
export function MissingBuildings({ lang, missing, onLeave }: Props) {
  const open = useOpenOrganelle();
  const parts = missingParts(lang, missing);
  if (parts === null) return null;
  return (
    <p className="missing-buildings" data-testid="missing-buildings">
      {parts.before}
      {parts.items.map((item, index) => (
        <Fragment key={item.organelle}>
          {index > 0 && parts.join}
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
        </Fragment>
      ))}
      {parts.after}
    </p>
  );
}
