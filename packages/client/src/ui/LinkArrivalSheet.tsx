import { enLink, frLink } from "@o27/data";
import type { LinkTextKey } from "@o27/data";
import { useEffect, useState } from "react";
import type { LinkArrival } from "../game/api";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { Dialog } from "./Dialog";
import "./LinkArrivalSheet.css";

interface Props {
  /** Ce qu'a donné le retour d'un lien par e-mail. */
  readonly link: Promise<LinkArrival>;
  readonly lang: Lang;
  readonly onDone: () => void;
  /** Le serveur n'a pas répondu : recharger la page refait l'échange avec le même lien. */
  readonly onRetry: () => void;
}

type Shown = Exclude<LinkArrival, "none" | "opened">;

/** Les textes de la fiche, chargés avec elle. */
const LINK_TEXTS: Readonly<Record<Lang, Readonly<Record<LinkTextKey, string>>>> = {
  fr: frLink,
  en: enLink,
};

const TEXTS: Readonly<Record<Shown, { readonly title: LinkTextKey; readonly text: LinkTextKey }>> =
  {
    linked: { title: "link.linked.title", text: "link.linked.text" },
    notHere: { title: "link.notHere.title", text: "link.notHere.text" },
    expired: { title: "link.expired.title", text: "link.expired.text" },
    failed: { title: "link.failed.title", text: "link.failed.text" },
  };

/**
 * Le lien reçu par e-mail n'a pas ouvert de session ici : il a seulement lié l'e-mail à la
 * partie de cet appareil, il a été demandé sur un autre appareil ou un autre navigateur, il
 * a expiré, ou le serveur n'a pas répondu. La fiche le dit, et dit quoi faire.
 */
export function LinkArrivalSheet({ link, lang, onDone, onRetry }: Props) {
  const t = (key: LinkTextKey): string => LINK_TEXTS[lang][key];
  const [arrival, setArrival] = useState<Shown | null>(null);

  useEffect(() => {
    let alive = true;
    void link.then((found) => {
      if (!alive) return;
      if (found === "none" || found === "opened") onDone();
      else setArrival(found);
    });
    return () => {
      alive = false;
    };
  }, [link, onDone]);

  if (arrival === null) return <span hidden data-sheet-wait="" />;
  const texts = TEXTS[arrival];

  return (
    <Dialog
      veilClassName="veil veil-bottom link-arrival"
      className="sheet"
      testId="link-arrival"
      isFront
      close={{ label: translate(lang, "action.close"), onClose: onDone }}
    >
      {(titleId) => (
        <>
          <div className="sheet-head sheet-head-plain">
            <div>
              <h2 id={titleId}>{t(texts.title)}</h2>
            </div>
          </div>
          <p className="sheet-role" data-testid={`link-arrival-${arrival}`}>
            {t(texts.text)}
          </p>
          {(arrival === "notHere" || arrival === "expired") && (
            <p className="sheet-role">{t("link.again")}</p>
          )}
          <div className="account-form">
            {arrival === "failed" && (
              <button type="button" className="button" onClick={onRetry}>
                {t("link.retry")}
              </button>
            )}
            <button
              type="button"
              className={arrival === "failed" ? "link-button" : "button"}
              data-testid="link-arrival-back"
              onClick={onDone}
            >
              {translate(lang, "action.continue")}
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
}
