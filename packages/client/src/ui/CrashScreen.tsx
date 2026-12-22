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
  /** Une erreur d'affichage, ou un site devenu trop ancien pour le serveur (R-06). */
  readonly reason?: "crash" | "outdated";
}

/**
 * Ce que montre la barrière d'erreur : ce qui s'est passé, que la partie est gardée, et un
 * seul geste, « Recharger » (règles F-05, F-14). Jamais le message technique. Le même écran dit
 * aussi qu'une nouvelle version du jeu est en ligne (règle C-16).
 */
export function CrashScreen({ lang, inline = false, reason = "crash" }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const titleId = useId();
  const reload = useRef<HTMLButtonElement>(null);
  // En page entière, rien d'autre n'est à l'écran : le focus va sur le seul geste (F-11).
  useEffect(() => {
    if (!inline) reload.current?.focus();
  }, [inline]);
  // En page entière, l'écran n'a pas d'en-tête : la barre du navigateur prend son panneau.
  useBrowserBar(inline ? null : "--panel");
  // En ligne, la page garde son propre titre principal.
  const Title = inline ? "h2" : "h1";
  return (
    <section
      className={inline ? "crash crash-inline" : "crash"}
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
        {t("action.reload")}
      </button>
    </section>
  );
}
