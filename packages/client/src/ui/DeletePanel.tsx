import type { TextKey } from "@o27/data";
import { useState } from "react";
import type { Community } from "../game/community";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./DeletePanel.css";

interface Props {
  readonly community: Community | null;
  readonly lang: Lang;
  /** Faux hors de cet écran : rien ne se voit, mais tout reste monté (une panne reste dite). */
  readonly shown: boolean;
  /** Un envoi en cours, partagé avec le lien par e-mail : un seul à la fois. */
  readonly busy: boolean;
  readonly onBusy: (busy: boolean) => void;
  /** « Non, je garde ma partie » : revenir au menu. */
  readonly onCancel: () => void;
  /** Le compte vient d'être supprimé : l'appareil doit tout oublier et repartir de zéro. */
  readonly onDeleted: () => void;
}

/**
 * Supprimer son compte, depuis « Ma partie » : la confirmation en deux temps dit tout ce qui
 * sera perdu (règle F-13) ; une panne le dit et ne perd rien.
 */
export function DeletePanel(props: Props) {
  const { community, lang, shown, busy, onBusy, onCancel, onDeleted } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const [failed, setFailed] = useState(false);

  const erase = (): void => {
    if (community === null) return;
    onBusy(true);
    setFailed(false);
    void community.deleteAccount().then((done) => {
      onBusy(false);
      if (done) onDeleted();
      else setFailed(true);
    });
  };

  if (!shown) return null;
  return (
    <div className="delete-panel" data-testid="delete-panel">
      <p className="sheet-role">{t("delete.text")}</p>
      {failed && (
        <p className="account-error" role="alert" data-testid="delete-failed">
          {t("delete.failed")}
        </p>
      )}
      <button type="button" className="button" data-testid="delete-cancel" onClick={onCancel}>
        {t("delete.cancel")}
      </button>
      <button
        type="button"
        className="button button-quiet"
        disabled={busy}
        data-testid="delete-confirm"
        onClick={erase}
      >
        {t("delete.confirm")}
      </button>
    </div>
  );
}
