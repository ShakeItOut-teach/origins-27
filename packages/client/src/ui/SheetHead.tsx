import type { OrganelleId } from "@o27/data";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { GlyphClose } from "./GlyphClose";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { SheetLevel } from "./SheetLevel";

/**
 * Le haut de la fiche d'un organite (G-60) : sa gravure, son nom, son niveau en pilule quand il en
 * a un à montrer (`level` à null sinon), la croix au trait qui ferme.
 */
export function SheetHead(props: {
  readonly lang: Lang;
  readonly id: OrganelleId;
  readonly level: number | null;
  readonly onClose: () => void;
  /** L'identifiant du titre, que la fenêtre (`Dialog`) relie par `aria-labelledby`. */
  readonly titleId?: string;
}) {
  const { lang, id, level } = props;
  return (
    <div className="sheet-head">
      <span className="sheet-icon">
        <OrganelleGlyph id={id} />
      </span>
      <div>
        <h2 id={props.titleId}>{translate(lang, `organelle.${id}.name`)}</h2>
        {level !== null && <SheetLevel lang={lang} level={level} />}
      </div>
      <GlyphClose label={translate(lang, "action.close")} onClose={props.onClose} />
    </div>
  );
}
