import type { TextKey } from "@o27/data";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./StillPlate.css";

/**
 * Pourquoi la planche vivante n'est pas là : elle arrive, PixiJS ne peut pas dessiner la
 * cellule, la planche vivante a levé une erreur, ou PixiJS ne peut pas dessiner la carte.
 */
export type StillWhy = "waiting" | "failed" | "crashed" | "map";

interface Props {
  readonly why: StillWhy;
  readonly lang: Lang;
  /** La cellule reste touchable : un toucher récolte, comme sur la planche vivante. */
  readonly tap?: { readonly label: string; readonly onTap: () => void };
}

/** La légende de chaque cas, et si la planche fixe s'affiche. */
const LOOKS: Readonly<Record<StillWhy, { readonly plate: boolean; readonly caption: TextKey }>> = {
  waiting: { plate: false, caption: "part.wait" },
  failed: { plate: true, caption: "plate.still.cell" },
  crashed: { plate: true, caption: "crash.title" },
  map: { plate: false, caption: "plate.still.map" },
};

/**
 * Ce qui tient la place d'une planche vivante. Pendant l'attente, le champ du microscope reste
 * vide (le disque de la lame) : la planche fixe `public/planches/cellule.svg` montre une
 * cellule complète, avec des organites qu'un débutant n'a pas (règle F-03). Elle ne s'affiche
 * qu'en cas de panne, et sa légende ne dit pas que c'est la cellule du joueur. La cellule reste
 * touchable dans tous les cas : le jeu reste jouable autour.
 */
export function StillPlate({ why, lang, tap }: Props) {
  const look = LOOKS[why];
  const image = look.plate ? (
    <img
      className="still-plate-image"
      src="/planches/cellule.svg"
      alt=""
      width="640"
      height="640"
    />
  ) : null;
  return (
    <div className="still-plate" data-testid={`still-plate-${why}`}>
      {tap === undefined ? (
        image
      ) : (
        <button
          type="button"
          className="still-plate-touch"
          aria-label={tap.label}
          data-testid="cell"
          onClick={tap.onTap}
        >
          {image}
        </button>
      )}
      <div className={`still-plate-legend${why === "waiting" ? " is-waiting" : ""}`}>
        <p className="still-plate-caption">{translate(lang, look.caption)}</p>
        {why === "crashed" && (
          <button
            type="button"
            className="button button-small"
            data-testid="crash-reload"
            onClick={() => {
              window.location.reload();
            }}
          >
            {translate(lang, "action.reload")}
          </button>
        )}
      </div>
    </div>
  );
}
