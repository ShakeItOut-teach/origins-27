import { useEffect, useId, useRef } from "react";
import type { ReactNode, RefObject } from "react";
import { FOCUSABLE, dialogKey, firstFocus, tabTarget } from "../game/dialogFocus";
import "./Dialog.css";

/** Ce qui ferme un dialogue : Échap, le clic à côté (libellé pour lecteur d'écran), une croix. */
export interface DialogClose {
  readonly label: string;
  readonly onClose: () => void;
}

function focusablesIn(panel: HTMLElement): HTMLElement[] {
  return Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
}

/** Tab et Maj+Tab tournent dans le dialogue : du dernier élément au premier, et retour. */
function keepTabInside(panel: HTMLElement, event: KeyboardEvent) {
  const focusables = focusablesIn(panel);
  const active = document.activeElement;
  const index = focusables.findIndex((element) => element === active);
  const target = tabTarget(index, focusables.length, event.shiftKey);
  if (target === null) return;
  event.preventDefault();
  (focusables[target] ?? panel).focus();
}

/**
 * Le seul dialogue du jeu (règle F-12). Il pose le focus à l'ouverture, le garde dedans et le
 * rend à la fermeture. Avec `close`, Échap et le clic à côté le ferment ; sans, le joueur doit
 * choisir. `children` reçoit l'identifiant à poser sur le titre, et celui de la phrase qui le
 * décrit : avec `described`, les lecteurs d'écran la lisent après le titre, à l'ouverture. Une
 * fiche qui nomme elle-même son titre (`titleId`) passe son contenu tel quel.
 */
export function Dialog(props: {
  readonly role?: "dialog" | "alertdialog";
  readonly veilClassName: string;
  readonly className: string;
  readonly testId?: string;
  readonly close?: DialogClose;
  readonly initialFocus?: RefObject<HTMLElement | null>;
  readonly described?: boolean;
  readonly titleId?: string;
  readonly children: ReactNode | ((titleId: string, textId: string) => ReactNode);
}) {
  const ownTitleId = useId();
  const titleId = props.titleId ?? ownTitleId;
  const textId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(props.close?.onClose);
  useEffect(() => {
    onCloseRef.current = props.close?.onClose;
  });
  const initialFocus = props.initialFocus;

  useEffect(() => {
    const panel = panelRef.current;
    if (panel === null) return;
    const previous = document.activeElement;
    const designated = initialFocus?.current ?? null;
    firstFocus<HTMLElement>(designated, focusablesIn(panel), panel).focus();
    const onKeyDown = (event: KeyboardEvent) => {
      const onClose = onCloseRef.current;
      const action = dialogKey(event.key, onClose !== undefined);
      if (action === null) return;
      // Un dialogue ouvert dans un autre : seul le plus proche de la touche répond.
      event.stopPropagation();
      if (action === "tab") keepTabInside(panel, event);
      else onClose?.();
    };
    panel.addEventListener("keydown", onKeyDown);
    return () => {
      panel.removeEventListener("keydown", onKeyDown);
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [initialFocus]);

  return (
    <div className={props.veilClassName}>
      {props.close === undefined ? null : (
        <button
          type="button"
          className="dialog-backdrop"
          data-testid="dialog-backdrop"
          tabIndex={-1}
          aria-label={props.close.label}
          onClick={props.close.onClose}
        />
      )}
      <div
        ref={panelRef}
        className={`dialog ${props.className}`}
        role={props.role ?? "dialog"}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={props.described === true ? textId : undefined}
        tabIndex={-1}
        data-testid={props.testId}
      >
        {typeof props.children === "function" ? props.children(titleId, textId) : props.children}
      </div>
    </div>
  );
}
