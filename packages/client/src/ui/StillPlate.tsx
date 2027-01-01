import type { TextKey } from "@o27/data";
import { failedAction } from "../game/lazyPart";
import type { PartGap } from "../game/lazyPart";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./StillPlate.css";

/**
 * Pourquoi la planche vivante n'est pas là : elle arrive, son morceau ne s'est pas téléchargé,
 * elle a levé une erreur (voir `PartGap`), PixiJS ne peut pas dessiner la cellule (`failed`)
 * ou la carte (`map`).
 */
export type StillGap = PartGap | { readonly kind: "failed" } | { readonly kind: "map" };

interface Props {
  readonly gap: StillGap;
  readonly lang: Lang;
}

const reload = (): void => {
  window.location.reload();
};

/** Le geste qui répare : réessayer ou recharger. Un seul, ou aucun. */
function repairOf(gap: StillGap): { readonly label: TextKey; readonly act: () => void } | null {
  if (gap.kind === "crashed") return { label: "action.reload", act: reload };
  if (gap.kind !== "missing") return null;
  return failedAction(gap.tries) === "retry"
    ? { label: "action.retry", act: gap.retry }
    : { label: "action.reload", act: reload };
}

/** Le titre de la légende, et son texte s'il en a un. */
const CAPTIONS: Readonly<Record<StillGap["kind"], readonly TextKey[]>> = {
  waiting: ["part.wait"],
  missing: ["part.failed.title", "part.failed.text"],
  crashed: ["crash.title"],
  failed: ["plate.still.cell"],
  map: ["plate.still.map"],
};

/**
 * Ce qui tient la place d'une planche vivante. La planche fixe `public/planches/cellule.svg`
 * montre une cellule complète, avec des organites qu'un débutant n'a pas (règle F-03) : elle ne
 * s'affiche que lorsque PixiJS ne peut pas dessiner la cellule, avec une légende qui ne dit pas
 * que c'est celle du joueur. Partout ailleurs, le champ du microscope reste vide : le jeu
 * reste jouable autour.
 */
export function StillPlate({ gap, lang }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const image =
    gap.kind === "failed" ? (
      <img
        className="still-plate-image"
        src="/planches/cellule.svg"
        alt=""
        width="640"
        height="640"
      />
    ) : null;
  const repair = repairOf(gap);
  const [title, text] = CAPTIONS[gap.kind];
  return (
    <div className="still-plate" data-testid={`still-plate-${gap.kind}`}>
      {image}
      <div
        className={`still-plate-legend is-${gap.kind}`}
        {...(gap.kind === "waiting" ? { role: "status" } : {})}
      >
        {title !== undefined && <p className="still-plate-caption">{t(title)}</p>}
        {text !== undefined && <p className="still-plate-caption">{t(text)}</p>}
        {repair !== null && (
          <button
            type="button"
            className="button button-small"
            data-testid="still-plate-repair"
            onClick={repair.act}
          >
            {t(repair.label)}
          </button>
        )}
      </div>
    </div>
  );
}
