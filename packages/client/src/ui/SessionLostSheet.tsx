import type { TextKey } from "@o27/data";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode, RefObject } from "react";
import type { Account, LinkResult } from "../game/api";
import type { KeptDesk } from "../game/keptDesk";
import type { SessionStatus } from "../game/session";
import { translate } from "../game/text";
import { useBackKey } from "../game/useBackKey";
import type { Lang } from "../game/text";
import { Dialog } from "./Dialog";
import { KeptGameBack } from "./OnDemandViews";
import "./SessionLostSheet.css";

interface Props {
  readonly session: SessionStatus;
  readonly account: Account;
  readonly kept: KeptDesk | null;
  readonly lang: Lang;
  readonly moving: boolean;
  /** Le joueur a choisi une nouvelle partie : l'appareil oublie l'ancienne et recharge. */
  readonly onStartOver: () => void;
}

const RESULT_TEXT: Readonly<Record<Exclude<LinkResult, "sent">, TextKey>> = {
  invalid: "account.invalid",
  unlinked: "account.unlinked",
  tooMany: "account.tooMany",
  failed: "session.lost.failed",
};

/** « Commencer une nouvelle partie ? » : dire ce qui sera perdu, puis oui ou non. */
function ConfirmStart(props: {
  readonly t: (key: TextKey) => string;
  readonly moving: ReactNode;
  readonly noRef: RefObject<HTMLButtonElement | null>;
  readonly onYes: () => void;
  readonly onNo: () => void;
}) {
  return (
    <div className="account-form">
      <p className="sheet-role">{props.t("session.lost.confirm")}</p>
      {props.moving}
      <button type="button" className="button" data-testid="session-lost-yes" onClick={props.onYes}>
        {props.t("session.lost.yes")}
      </button>
      <button
        ref={props.noRef}
        type="button"
        className="link-button"
        data-testid="session-lost-no"
        onClick={props.onNo}
      >
        {props.t("session.lost.no")}
      </button>
    </div>
  );
}

function OtherGame({ desk, lang }: { readonly desk: KeptDesk; readonly lang: Lang }) {
  const { subscribe, list } = desk.games;
  const game = useSyncExternalStore(subscribe, list).at(-1);
  if (game === undefined) return null;
  return <KeptGameBack key={String(game.since)} {...{ desk, game, lang }} />;
}

/** Ce que montre la fiche : le lien par e-mail, le lien envoyé, ou la confirmation. */
type View = "link" | "sent" | "confirm";

/**
 * Le serveur ne reconnaît plus la session de l'appareil. Rien n'est créé à la place du joueur :
 * il choisit lui-même de rouvrir sa partie par e-mail, ou d'en commencer une nouvelle. La fiche
 * ne se ferme pas d'elle-même ; un seul bouton principal se voit à la fois.
 */
export function SessionLostSheet(props: Props) {
  const { session, account, kept, lang, moving, onStartOver } = props;
  const lost = useSyncExternalStore(session.subscribe, session.lost);
  const t = (key: TextKey): string => translate(lang, key);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<LinkResult | null>(null);
  const [confirming, setConfirming] = useState(false);
  if (confirming && !lost) setConfirming(false);
  useBackKey(
    () => {
      setConfirming(false);
    },
    Number(confirming && lost),
    { isFront: true },
  );
  const emailRef = useRef<HTMLInputElement>(null);
  const sentRef = useRef<HTMLParagraphElement>(null);
  const noRef = useRef<HTMLButtonElement>(null);
  const view: View = confirming ? "confirm" : result === "sent" ? "sent" : "link";

  // Quand la fiche change de contenu, le focus suit : il ne retombe jamais hors de la fiche.
  useEffect(() => {
    const target = { link: emailRef, sent: sentRef, confirm: noRef }[view];
    target.current?.focus();
  }, [view]);

  if (!lost) return null;

  const waits = moving && (
    <p className="sheet-role" data-testid="session-lost-moving">
      {t("session.lost.moving")}
    </p>
  );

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
    <Dialog
      role="alertdialog"
      veilClassName="veil veil-bottom session-lost"
      className="sheet"
      testId="session-lost"
      isFront
      initialFocus={emailRef}
    >
      {(titleId) => (
        <>
          <div className="sheet-head sheet-head-plain">
            <div>
              <h2 id={titleId}>{t("session.lost.title")}</h2>
            </div>
          </div>
          {view === "sent" && (
            <p className="sheet-role" ref={sentRef} tabIndex={-1} data-testid="session-lost-sent">
              {t("account.sent")}
            </p>
          )}
          {view === "link" && (
            <form
              className="account-form"
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
            >
              <p className="sheet-role">{t("session.lost.text")}</p>
              {waits}
              <input
                ref={emailRef}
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
              {result !== null && result !== "sent" && (
                <p className="account-error" role="alert">
                  {t(RESULT_TEXT[result])}
                </p>
              )}
              <button type="submit" className="button" disabled={busy}>
                {t("account.send")}
              </button>
            </form>
          )}
          {view !== "confirm" && kept !== null && <OtherGame desk={kept} lang={lang} />}
          {view === "confirm" ? (
            <ConfirmStart
              t={t}
              moving={waits}
              noRef={noRef}
              onYes={onStartOver}
              onNo={() => {
                setConfirming(false);
              }}
            />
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
        </>
      )}
    </Dialog>
  );
}
