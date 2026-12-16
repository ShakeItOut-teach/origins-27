import type { TroopId } from "@o27/data";
import type { CSSProperties } from "react";
import { troopLook } from "../game/glyphsTroops";
import { troopDelay } from "../game/livingTroops";
import type { Alive } from "../game/livingTroops";
import { Glyph } from "./Glyph";
import "./TroopGlyph.css";

/**
 * Une cellule fille gravée (ADR 0107) : sa silhouette, et son rang dans une étiquette de couleur au
 * coin (choix 9A, 17A, 18A). Dans un texte (20 px), l'étiquette se tait : le nom est à côté.
 * Vivante (choix 12A), elle bat doucement de ses cils, de son fouet ou de ses pattes (`calm`) ;
 * celle qu'on a choisie nage pour de bon (`swim`). « Réduire les animations » l'arrête.
 * Dans une armée où marche un APEX (`small`), elle se montre deux fois plus petite : 10, 12 ou
 * 16 px au lieu de 20, 24 ou 32 (ADR 0116, demande du propriétaire du 15/12/2026). Ses règles
 * sont dans `TroopGlyphSmall.css`, que l’écran qui la montre importe : hors du premier chargement.
 * Fermée (`locked`, ADR 0131), elle se montre sans son étiquette : sous cadenas, aucun chiffre.
 */
export function TroopIcon({
  id,
  size = 20,
  alive = "still",
  small = false,
  locked = false,
}: {
  readonly id: TroopId;
  readonly size?: 20 | 24 | 32;
  readonly alive?: Alive;
  readonly small?: boolean;
  readonly locked?: boolean;
}) {
  const look = troopLook(id);
  const delay = { "--troop-delay": `${String(troopDelay(id))}s` } as CSSProperties;
  return (
    <span
      className={`troop-glyph is-${String(size)} is-${alive} moves-${look.loco}${small ? " is-small" : ""}`}
      style={delay}
      aria-hidden="true"
      data-troop-glyph={id}
    >
      <Glyph name={look.name} layers={look.layers} parts={look.parts} />
      {size !== 20 && !locked && (
        <span className={`troop-rank is-rank-${String(look.rank)}`} data-testid="troop-rank">
          {look.rank}
        </span>
      )}
    </span>
  );
}
