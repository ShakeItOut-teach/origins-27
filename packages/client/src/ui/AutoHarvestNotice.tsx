import type { TextKey } from "@o27/data";
import { useState } from "react";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { SheetFrame } from "./SheetFrame";
import "./AutoHarvestNotice.css";

/**
 * La fenêtre qui s'ouvre quand on active la récolte automatique (ADR 0101), avec les mots du
 * propriétaire : elle récolte pour vous, et elle consomme l'énergie. Cocher « J'ai compris »
 * puis fermer : elle ne s'ouvre plus sur cet appareil. Fermer sans cocher : elle reviendra à la
 * prochaine activation.
 */
export function AutoHarvestNotice(props: {
  readonly lang: Lang;
  /** La fenêtre se ferme ; `understood` vrai si « J'ai compris » est coché. */
  readonly onClose: (understood: boolean) => void;
}) {
  const t = (key: TextKey): string => translate(props.lang, key);
  const [understood, setUnderstood] = useState(false);
  const close = (): void => {
    props.onClose(understood);
  };
  return (
    <SheetFrame
      title={t("autoHarvest.name")}
      testId="auto-harvest-notice"
      closeLabel={t("action.close")}
      onClose={close}
    >
      <p className="sheet-role">{t("autoHarvest.notice")}</p>
      <label className="auto-harvest-understood">
        <input
          type="checkbox"
          checked={understood}
          data-testid="auto-harvest-understood"
          onChange={(event) => {
            setUnderstood(event.target.checked);
          }}
        />
        <span>{t("autoHarvest.understood")}</span>
      </label>
      <button
        type="button"
        className="button"
        data-testid="auto-harvest-notice-close"
        onClick={close}
      >
        {t("action.close")}
      </button>
    </SheetFrame>
  );
}
