import type { TextKey } from "@o27/data";
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import type { ComponentType, ReactNode } from "react";
import { failedAction } from "../game/lazyPart";
import type { Part } from "../game/lazyPart";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { Dialog } from "./Dialog";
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
   * Ce qui tient la place de l'écran pendant l'attente et après une panne : la planche fixe
   * de la cellule, par exemple. `failed` dit si le morceau n'est pas venu.
   */
  readonly still?: (failed: boolean) => ReactNode;
}

/**
 * Un écran chargé à la demande (règle F-15) : on voit qu'on l'attend, puis l'écran ; s'il ne
 * vient pas, on le dit et on propose de réessayer, puis de recharger (règle F-05).
 */
export function OnDemand<P extends { readonly lang: Lang }>({
  part,
  props,
  sheet = false,
  still,
}: Props<P>) {
  const state = useSyncExternalStore(part.subscribe, part.read);
  const titleId = useId();
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    void part.start();
  }, [part]);

  if (state.status === "ready") {
    const View = state.value;
    return <View {...props} />;
  }
  const hidden = "hidden" in props && props.hidden === true;
  if (hidden || closed) return null;
  if (still !== undefined) return still(state.status === "failed");
  const t = (key: TextKey): string => translate(props.lang, key);
  if (state.status === "waiting") {
    if (sheet) return null;
    return (
      <p className="on-demand-wait" role="status" data-testid="on-demand-wait">
        {t("part.wait")}
      </p>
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
          onClose: () => {
            setClosed(true);
          },
        }}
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
