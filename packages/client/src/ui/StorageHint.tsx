import type { PlayerState } from "@o27/core";
import type { ResourceId } from "@o27/data";
import { storePath } from "../game/missing";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { GoMark } from "./GoMark";

interface Props {
  readonly state: PlayerState;
  readonly cost: Readonly<Record<ResourceId, number>>;
  readonly lang: Lang;
  /** Ouvre la fiche de la Vacuole, pour l'améliorer. */
  readonly onOpenStore: () => void;
}

/**
 * Quand un prix dépasse la réserve, le joueur est bloqué : on le lui dit, et un bouton
 * l'emmène tout droit à ce qu'il faut améliorer. La Vacuole déjà au plus haut, le bouton mènerait
 * à une fiche qui refuse : on dit le chemin qui reste, la recherche ou la sortie des eaux (G-38).
 */
export function StorageHint({ state, cost, lang, onOpenStore }: Props) {
  const path = storePath(state, cost);
  if (path === null) return null;
  const store = translate(lang, "organelle.vacuole.name");
  if (path.kind === "storeTop") {
    const top = path.land ? "sheet.storeNeedsLand" : "sheet.storeTop";
    return (
      <p className="storage-hint" data-testid="storage-hint">
        <span>
          {fillText(translate(lang, top), {
            o: store,
            r: translate(lang, "evolution.reserve.name"),
          })}
        </span>
      </p>
    );
  }
  const action = path.build ? "sheet.buildStore" : "sheet.openStore";
  return (
    <p className="storage-hint" data-testid="storage-hint">
      <span>{fillText(translate(lang, "sheet.tooBig"), { o: store.toLowerCase() })}</span>
      <button
        type="button"
        className="link-button"
        data-testid="storage-hint-open"
        onClick={onOpenStore}
      >
        {fillText(translate(lang, action), { o: store })}
        <GoMark />
      </button>
    </p>
  );
}
