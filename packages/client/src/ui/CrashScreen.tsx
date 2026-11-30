import type { TextKey } from "@o27/data";
import { useId } from "react";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./CrashScreen.css";

interface Props {
  readonly lang: Lang;
  /** À la place d'une seule vue plutôt que de toute la page. */
  readonly inline?: boolean;
}

/**
 * Ce que montre la barrière d'erreur : ce qui s'est passé, que la partie est gardée, et un
 * seul geste, « Recharger » (règles F-05, F-14). Jamais le message technique.
 */
export function CrashScreen({ lang, inline = false }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const titleId = useId();
  // En ligne, la page garde son propre titre principal.
  const Title = inline ? "h2" : "h1";
  return (
    <section
      className={inline ? "crash crash-inline" : "crash"}
      role="alert"
      aria-labelledby={titleId}
      data-testid="crash"
    >
      <Title id={titleId} className="crash-title">
        {t("crash.title")}
      </Title>
      <p className="crash-text">{t("crash.text")}</p>
      <button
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
