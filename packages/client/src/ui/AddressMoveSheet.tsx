import { enAddress, frAddress } from "@o27/data";
import type { AddressTextKey } from "@o27/data";
import { useState } from "react";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { Dialog } from "./Dialog";
import "./AddressMoveSheet.css";

/** Ce que la fenêtre montre : la partie a déménagé, ou pas, et pourquoi. */
export type AddressView =
  | { readonly kind: "moved" }
  | {
      readonly kind: "failed";
      readonly reason: "conflict" | "expired" | "network";
      /** L'ancienne adresse, où la partie attend ; `null` : réessayer d'abord. */
      readonly back: string | null;
    }
  | { readonly kind: "stay" }
  | { readonly kind: "unreachable" };

interface Props {
  readonly view: AddressView;
  readonly lang: Lang;
  /** Refaire la dernière demande (le serveur n'a pas répondu). */
  readonly onRetry: () => void;
  /** À l'ancienne adresse : relancer le déménagement. */
  readonly onMoveAgain: () => void;
}

/** Les textes de la fenêtre, chargés avec elle. */
const ADDRESS_TEXTS: Readonly<Record<Lang, Readonly<Record<AddressTextKey, string>>>> = {
  fr: frAddress,
  en: enAddress,
};

const TITLE: Readonly<Record<AddressView["kind"], AddressTextKey>> = {
  moved: "address.moved.title",
  failed: "address.failed.title",
  stay: "address.stay.title",
  unreachable: "address.unreachable.title",
};

const FAILED_TEXT: Readonly<Record<"conflict" | "expired" | "network", AddressTextKey>> = {
  conflict: "address.failed.conflict",
  expired: "address.failed.expired",
  network: "address.failed.network",
};

function textsOf(view: AddressView): readonly AddressTextKey[] {
  if (view.kind === "moved") return ["address.moved.text", "address.moved.again"];
  if (view.kind === "failed") return [FAILED_TEXT[view.reason]];
  if (view.kind === "stay") return ["address.stay.text"];
  return ["address.unreachable.text"];
}

/** Le geste principal de la fenêtre, s'il y en a un autre que « Continuer ». */
function MainAction(props: {
  readonly view: AddressView;
  readonly t: (key: AddressTextKey) => string;
  readonly onRetry: () => void;
  readonly onMoveAgain: () => void;
}) {
  const { view, t } = props;
  if (view.kind === "failed" && view.back !== null) {
    return (
      <a className="button" href={view.back} data-testid="address-back">
        {t("address.back")}
      </a>
    );
  }
  if ((view.kind === "failed" && view.back === null) || view.kind === "unreachable") {
    return (
      <button type="button" className="button" data-testid="address-retry" onClick={props.onRetry}>
        {t("address.retry")}
      </button>
    );
  }
  if (view.kind === "stay") {
    return (
      <button
        type="button"
        className="button"
        data-testid="address-move"
        onClick={props.onMoveAgain}
      >
        {t("address.stay.move")}
      </button>
    );
  }
  return null;
}

/**
 * Le déménagement vers la nouvelle adresse du jeu (ADR 0132) : la partie a suivi, ou elle est
 * restée à l'ancienne adresse, intacte, et la fenêtre dit quoi faire. Tant que le serveur n'a
 * pas dit où est la partie, rien d'autre ne s'ouvre : fermer la fenêtre repose la question.
 */
export function AddressMoveSheet({ view, lang, onRetry, onMoveAgain }: Props) {
  const t = (key: AddressTextKey): string => ADDRESS_TEXTS[lang][key];
  const [closed, setClosed] = useState(false);
  if (closed) return null;
  const hide = (): void => {
    setClosed(true);
  };
  const close = view.kind === "unreachable" ? onRetry : hide;
  const plain = view.kind === "moved";

  return (
    <Dialog
      veilClassName="veil veil-bottom address-move"
      className="sheet"
      testId="address-move"
      close={{ label: translate(lang, "action.close"), onClose: close }}
    >
      {(titleId) => (
        <>
          <div className="sheet-head sheet-head-plain">
            <div>
              <h2 id={titleId}>{t(TITLE[view.kind])}</h2>
            </div>
          </div>
          {textsOf(view).map((key) => (
            <p key={key} className="sheet-role" data-testid={key}>
              {t(key)}
            </p>
          ))}
          <div className="account-form">
            <MainAction view={view} t={t} onRetry={onRetry} onMoveAgain={onMoveAgain} />
            {view.kind !== "unreachable" && (
              <button
                type="button"
                className={plain ? "button" : "link-button"}
                data-testid="address-continue"
                onClick={hide}
              >
                {translate(lang, "action.continue")}
              </button>
            )}
          </div>
        </>
      )}
    </Dialog>
  );
}
