import type { PigmentId, TextKey } from "@o27/data";
import { useState } from "react";
import type { CSSProperties } from "react";
import { washColor } from "../game/pigment";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { PigmentPicker } from "./PigmentPicker";
import "./TitlePage.css";

interface Props {
  readonly lang: Lang;
  /** Le pigment proposé d'office : le plus proche de la teinte que la cellule a déjà. */
  readonly suggested: PigmentId;
  /** Le joueur a touché « Naître » : la page se lève, la cellule naît de ce pigment. */
  readonly onStart: (pigment: PigmentId) => void;
}

/**
 * Le premier écran d'une partie neuve : la page de titre de l'atlas. Elle dit la promesse du
 * jeu en une phrase, laisse choisir la teinte de la cellule (ADR 0075) et n'offre qu'un geste
 * pour entrer : qui ne touche pas au nuancier garde le pigment proposé. Un joueur qui a déjà
 * joué ne la revoit pas.
 */
export function TitlePage({ lang, suggested, onStart }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const [picked, setPicked] = useState<PigmentId>(suggested);
  return (
    <div className="opening" data-testid="opening">
      <p className="opening-head" aria-hidden="true">
        <span>Origins · XXVII</span>
        <span>Pl. I</span>
      </p>
      {/* La planche sans son lavis, et par-dessus le lavis, de la teinte du pigment pris. */}
      <div
        className="opening-cell"
        data-testid="opening-cell"
        style={{ "--wash": washColor(picked) } as CSSProperties}
      >
        <img src="/planches/cellule-nue.svg" alt="" width="640" height="640" />
        <span className="opening-wash" aria-hidden="true" />
      </div>
      <h1 className="opening-title">
        <span>Origins</span>
        <span>XXVII</span>
      </h1>
      <p className="opening-text">{t("opening.text")}</p>
      <PigmentPicker lang={lang} picked={picked} onPick={setPicked} />
      <button
        type="button"
        className="button"
        data-testid="opening-start"
        onClick={() => {
          onStart(picked);
        }}
      >
        {t("opening.start")}
      </button>
      <p className="opening-note">{t("opening.note")}</p>
    </div>
  );
}
