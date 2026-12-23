import type { TextKey } from "@o27/data";
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import type { ComponentType, ReactNode } from "react";
import { failedAction, retryWhenOnline } from "../game/lazyPart";
import type { Part, PartGap } from "../game/lazyPart";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { CrashScreen } from "./CrashScreen";
import { Dialog } from "./Dialog";
import { ErrorBoundary } from "./ErrorBoundary";
import { Voice } from "./Voice";
import "./OnDemand.css";

interface Props<P> {
  /** Le morceau qui porte l'écran. */
  readonly part: Part<ComponentType<P>>;
  /** Ce que l'écran reçoit, une fois arrivé. */
  readonly props: P;
  /**
   * L'écran est une fiche qui passe devant le jeu : on n'en montre pas l'attente, et sa panne
   * s'affiche elle aussi en fiche, que le joueur peut fermer.
   */
  readonly sheet?: boolean;
  /**
   * Pour une fiche : ce que la fermeture de sa panne (Échap, un toucher sur le voile ; pas de
   * croix, ADR 0152, décision 18) ferme en plus de la panne, chez l'appelant (les réglages de la
   * lame, par exemple). Sans, seule la panne se ferme.
   */
  readonly onDismiss?: () => void;
  /** Pour une fiche : à qui la panne rend le focus en se fermant (F-12). */
  readonly returnFocus?: (() => HTMLElement | null) | undefined;
  /**
   * Ce qui tient la place de l'écran pendant l'attente, quand le morceau n'est pas venu, et
   * quand l'écran a levé une erreur : la planche fixe de la cellule, par exemple.
   */
  readonly still?: (gap: PartGap) => ReactNode;
}

/**
 * Un écran chargé à la demande (règle F-15) : on voit qu'on l'attend, puis l'écran ; s'il ne
 * vient pas, on le dit et on propose de réessayer, puis de recharger (règle F-05).
 */
export function OnDemand<P extends { readonly lang: Lang }>({
  part,
  props,
  sheet = false,
  onDismiss,
  returnFocus,
  still,
}: Props<P>) {
  // Le même état au rendu sur le serveur (un essai) : on y voit l'attente.
  const state = useSyncExternalStore(part.subscribe, part.read, part.read);
  const titleId = useId();
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    void part.start();
    return retryWhenOnline(part, window);
  }, [part]);

  const hidden = "hidden" in props && props.hidden === true;
  if (state.status === "ready") {
    const View = state.value;
    // Une erreur de rendu de l'écran reste chez lui : le reste du jeu continue (règle F-05).
    const crashed = still?.({ kind: "crashed" }) ?? <CrashScreen lang={props.lang} inline />;
    return (
      <ErrorBoundary fallback={hidden ? null : crashed}>
        <View {...props} />
      </ErrorBoundary>
    );
  }
  if (hidden || closed) return null;
  if (still !== undefined) {
    return still(
      state.status === "waiting"
        ? { kind: "waiting" }
        : {
            kind: "missing",
            tries: state.tries,
            retry: () => {
              void part.start();
            },
          },
    );
  }
  const t = (key: TextKey): string => translate(props.lang, key);
  if (state.status === "waiting") {
    if (sheet) return <span hidden data-sheet-wait="" />;
    return (
      <>
        <p className="on-demand-wait" data-testid="on-demand-wait">
          {t("part.wait")}
        </p>
        <Voice>{t("part.wait")}</Voice>
      </>
    );
  }

  const action = failedAction(state.tries);
  const body = (titleId: string) => (
    <>
      <h2 id={titleId} className="on-demand-title">
        {t("part.failed.title")}
      </h2>
      <p className="on-demand-text">{t("part.failed.text")}</p>
      <button
        type="button"
        className="button"
        data-testid={`on-demand-${action}`}
        onClick={() => {
          if (action === "retry") void part.start();
          else window.location.reload();
        }}
      >
        {t(action === "retry" ? "action.retry" : "action.reload")}
      </button>
    </>
  );
  if (sheet) {
    return (
      <Dialog
        veilClassName="veil veil-bottom on-demand-veil"
        className="sheet on-demand-failed"
        testId="on-demand-failed"
        close={{
          label: t("action.close"),
          onClose:
            onDismiss ??
            (() => {
              setClosed(true);
            }),
        }}
        returnFocus={returnFocus}
      >
        {body}
      </Dialog>
    );
  }
  return (
    <section
      className="on-demand-failed"
      role="alert"
      aria-labelledby={titleId}
      data-testid="on-demand-failed"
    >
      {body(titleId)}
    </section>
  );
}
