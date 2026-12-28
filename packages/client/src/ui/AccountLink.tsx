import { enLink, frLink } from "@o27/data";
import type { TextKey } from "@o27/data";
import { useContext, useEffect, useState } from "react";
import type { Account, LinkResult } from "../game/api";
import { Kept } from "../game/keptDesk";
import { translate } from "../game/text";
import type { Lang } from "../game/text";

interface Props {
  /** Absent quand le jeu tourne sans serveur : il n'y a alors rien à lier. */
  readonly account: Account | null;
  readonly lang: Lang;
  /**
   * Faux hors du menu : rien ne se voit, mais tout reste monté. L'e-mail tapé et le message
   * « envoyé » survivent à un aller-retour, et le serveur n'est pas redemandé.
   */
  readonly shown: boolean;
  /** Un envoi en cours, partagé avec la suppression du compte : un seul à la fois. */
  readonly busy: boolean;
  readonly onBusy: (busy: boolean) => void;
}

const RESULT_TEXT: Readonly<Record<LinkResult, TextKey>> = {
  sent: "account.sent",
  invalid: "account.invalid",
  unlinked: "account.unlinked",
  tooMany: "account.tooMany",
  failed: "account.failed",
};

export function LinkNote({ lang }: { readonly lang: Lang }) {
  const isShut = useContext(Kept)?.games.canReopen() === false;
  const shut = (lang === "fr" ? frLink : enLink)["link.kept.note"];
  return <p className="account-note">{isShut ? shut : translate(lang, "account.note")}</p>;
}

export function AccountLink({ account, lang, shown, busy, onBusy }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const [linked, setLinked] = useState<string | null | undefined>(undefined);
  const [email, setEmail] = useState("");
  const [result, setResult] = useState<LinkResult | null>(null);

  useEffect(() => {
    if (account === null) return;
    let alive = true;
    account.whoAmI().then(
      (found) => {
        if (alive) setLinked(found);
      },
      () => {
        if (alive) setLinked(null);
      },
    );
    return () => {
      alive = false;
    };
  }, [account]);

  const submit = (): void => {
    if (account === null) return;
    onBusy(true);
    setResult(null);
    account.linkEmail(email.trim(), window.location.origin).then(
      (outcome) => {
        onBusy(false);
        setResult(outcome);
      },
      () => {
        onBusy(false);
        setResult("failed");
      },
    );
  };

  if (!shown || linked === undefined) return null;
  if (typeof linked === "string") {
    return (
      <p className="sheet-role" data-testid="account-linked">
        {t("account.linked")} <strong>{linked}</strong>
      </p>
    );
  }
  if (result === "sent") {
    return (
      <p className="sheet-role" data-testid="account-result">
        {t("account.sent")}
      </p>
    );
  }
  return (
    <form
      className="account-form"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <p className="sheet-role">{t("account.keep")}</p>
      <input
        className="field"
        type="email"
        required
        autoComplete="email"
        inputMode="email"
        placeholder={t("account.email")}
        aria-label={t("account.email")}
        value={email}
        data-testid="account-email"
        onChange={(event) => {
          setEmail(event.target.value);
        }}
      />
      {result !== null && (
        <p className="account-error" role="alert" data-testid="account-result">
          {t(RESULT_TEXT[result])}
        </p>
      )}
      <button type="submit" className="button" disabled={busy} data-testid="account-send">
        {t("account.send")}
      </button>
      <LinkNote lang={lang} />
    </form>
  );
}
