import type { TextKey } from "@o27/data";
import { useState, useSyncExternalStore } from "react";
import type { Account, LinkResult } from "../game/api";
import type { SessionStatus } from "../game/session";
import { translate } from "../game/text";
import "./SessionLostSheet.css";
import type { Lang } from "../game/text";

interface Props {
  readonly session: SessionStatus;
  readonly account: Account;
  readonly lang: Lang;
  /** Le joueur a choisi une nouvelle partie : l'appareil oublie l'ancienne et recharge. */
  readonly onStartOver: () => void;
}

const RESULT_TEXT: Readonly<Record<Exclude<LinkResult, "sent">, TextKey>> = {
  invalid: "account.invalid",
  tooMany: "account.tooMany",
  failed: "session.lost.failed",
};

/**
 * Le serveur ne reconnaît plus la session de l'appareil. Rien n'est créé à la place du joueur :
 * il choisit lui-même de rouvrir sa partie par e-mail, ou d'en commencer une nouvelle.
 */
export function SessionLostSheet({ session, account, lang, onStartOver }: Props) {
  const lost = useSyncExternalStore(session.subscribe, session.lost);
  const t = (key: TextKey): string => translate(lang, key);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<LinkResult | null>(null);
  const [confirming, setConfirming] = useState(false);
  if (!lost) return null;

  const submit = (): void => {
    setBusy(true);
    setResult(null);
    account.recover(email.trim(), window.location.origin).then(
      (outcome) => {
        setBusy(false);
        setResult(outcome);
      },
      () => {
        setBusy(false);
        setResult("failed");
      },
    );
  };

  return (
    <div className="veil veil-bottom session-lost">
      <div
        className="sheet"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="session-lost-title"
        data-testid="session-lost"
      >
        <div className="sheet-head sheet-head-plain">
          <div>
            <h2 id="session-lost-title">{t("session.lost.title")}</h2>
          </div>
        </div>
        {result === "sent" ? (
          <p className="sheet-role" data-testid="session-lost-sent">
            {t("account.sent")}
          </p>
        ) : (
          <form
            className="account-form"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <p className="sheet-role">{t("session.lost.text")}</p>
            <input
              className="field"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              placeholder={t("account.email")}
              aria-label={t("account.email")}
              value={email}
              data-testid="session-lost-email"
              onChange={(event) => {
                setEmail(event.target.value);
              }}
            />
            {result !== null && (
              <p className="account-error" role="alert">
                {t(RESULT_TEXT[result])}
              </p>
            )}
            <button type="submit" className="button" disabled={busy}>
              {t("account.send")}
            </button>
          </form>
        )}
        {confirming ? (
          <div className="account-form">
            <p className="account-note">{t("session.lost.confirm")}</p>
            <button
              type="button"
              className="button"
              data-testid="session-lost-yes"
              onClick={onStartOver}
            >
              {t("session.lost.yes")}
            </button>
            <button
              type="button"
              className="link-button"
              onClick={() => {
                setConfirming(false);
              }}
            >
              {t("session.lost.no")}
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="link-button"
            data-testid="session-lost-new"
            onClick={() => {
              setConfirming(true);
            }}
          >
            {t("session.lost.new")}
          </button>
        )}
      </div>
    </div>
  );
}
