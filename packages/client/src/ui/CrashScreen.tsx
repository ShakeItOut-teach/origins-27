import type { TextKey } from "@o27/data";
import { useEffect, useId, useRef } from "react";
import { useBrowserBar } from "../game/browserBar";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./CrashScreen.css";

interface Props {
  readonly lang: Lang;
  /** À la place d'une seule vue plutôt que de toute la page. */
  readonly inline?: boolean;
  readonly reason?: "crash" | "outdated" | "crowded" | "silent" | "late";
}

export function CrashScreen({ lang, inline = false, reason = "crash" }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const waits = reason === "crowded" || reason === "silent";
  const titleId = useId();
  const reload = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!inline && !waits) reload.current?.focus();
  }, [inline, waits]);
  // En page entière, l'écran n'a pas d'en-tête : la barre du navigateur prend son panneau.
  useBrowserBar(inline ? null : "--panel");
  // En ligne, la page garde son propre titre principal.
  const Title = inline ? "h2" : "h1";
  return (
    <section
      className={`crash${inline ? " crash-inline" : waits ? " crash-wait" : ""}`}
      role="alert"
      aria-labelledby={titleId}
      data-testid={reason}
    >
      <Title id={titleId} className="crash-title">
        {t(`${reason}.title`)}
      </Title>
      <p className="crash-text">{t(`${reason}.text`)}</p>
      <button
        ref={reload}
        type="button"
        className="button"
        data-testid="crash-reload"
        onClick={() => {
          window.location.reload();
        }}
      >
        {t(reason === "late" ? "action.retry" : "action.reload")}
      </button>
    </section>
  );
}
