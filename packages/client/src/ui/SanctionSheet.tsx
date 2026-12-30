import type { SanctionNoticeRead } from "@o27/data";
import { useState } from "react";
import { sanctionTexts } from "../game/sanction";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { Dialog } from "./Dialog";
import "./SanctionSheet.css";

interface Props {
  readonly notice: SanctionNoticeRead;
  readonly lang: Lang;
  /** « J'ai compris » : vrai si le serveur a rangé la sanction. */
  readonly onSeen: (id: number) => Promise<boolean>;
}

/**
 * La fenêtre d'une sanction, à la connexion du joueur sanctionné (tâche R-142d2 ; spécification
 * R-142, partie 7). Elle ne se ferme pas d'à côté : elle reste tant qu'il n'a pas touché « J'ai
 * compris », et revient à sa visite suivante si le serveur ne l'a pas entendu. Elle prend le
 * clavier : elle est donc devant tout (`--layer-top`, SanctionSheet.css). Elle ne nomme
 * personne d'autre que lui.
 */
export function SanctionSheet({ notice, lang, onSeen }: Props) {
  const [seen, setSeen] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const texts = sanctionTexts(notice);
  if (texts === null || seen === notice.id) return null;

  const understood = (): void => {
    setBusy(true);
    setFailed(false);
    void onSeen(notice.id).then((done) => {
      setBusy(false);
      if (done) setSeen(notice.id);
      else setFailed(true);
    });
  };

  return (
    <Dialog
      role="alertdialog"
      veilClassName="veil veil-bottom sanction-veil"
      className="sheet"
      testId="sanction"
      isFront
    >
      {(titleId) => (
        <>
          <div className="sheet-head sheet-head-plain">
            <div>
              <h2 id={titleId}>{translate(lang, texts.title)}</h2>
            </div>
          </div>
          <p className="sheet-role" data-testid={`sanction-${notice.sorte}`}>
            {translate(lang, texts.text)}
          </p>
          {failed && (
            <p className="account-error" role="alert" data-testid="sanction-failed">
              {translate(lang, "sanction.failed")}
            </p>
          )}
          <div className="account-form">
            <button
              type="button"
              className="button"
              disabled={busy}
              data-testid="sanction-understood"
              onClick={understood}
            >
              {translate(lang, "sanction.understood")}
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
}
