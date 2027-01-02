import { useEffect, useId, useRef } from "react";
import type { ReactNode, RefObject } from "react";
import { holdDialog, keepFocus, openSheet, watchFocus } from "../game/dialogFocus";
import "./Dialog.css";

/** Ce qui ferme un dialogue : Échap, le clic à côté (libellé pour lecteur d'écran), une croix. */
export interface DialogClose {
  readonly label: string;
  readonly onClose: () => void;
}

/**
 * Le seul dialogue du jeu (règle F-12). Il pose le focus à l'ouverture, le garde dedans et le
 * rend à la fermeture : à `returnFocus` s'il est donné, sinon à l'élément qui l'avait. Avec
 * `close`, Échap et le clic à côté le ferment ; sans, le joueur doit choisir. `children` reçoit
 * l'identifiant à poser sur le titre, et celui de la phrase qui le décrit : avec `described`,
 * les lecteurs d'écran la lisent après le titre, à l'ouverture. Une fiche qui nomme
 * elle-même son titre (`titleId`) passe son contenu tel quel.
 *
 * Avec `modal` faux, le dialogue laisse libre une région de la page, `around` (la lame, pour
 * en toucher un organite) : ni fond qui la couvre, ni `aria-modal`. Le focus est gardé dans
 * cette région et dans le dialogue : Tab tourne dans l'une puis dans l'autre, Échap le ferme
 * depuis l'une ou l'autre, et un toucher ailleurs le ferme d'abord (F-12, game/dialogFocus.ts).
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
  readonly modal?: boolean;
  readonly isFront?: boolean;
  readonly around?: RefObject<HTMLElement | null> | undefined;
  /** À qui rendre le focus à la fermeture, quand ce n'est pas l'élément qui l'avait à l'ouverture. */
  readonly returnFocus?: (() => HTMLElement | null) | undefined;
  readonly children: ReactNode | ((titleId: string, textId: string) => ReactNode);
}) {
  const ownTitleId = useId();
  const titleId = props.titleId ?? ownTitleId;
  const textId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(props.close?.onClose);
  const returnRef = useRef(props.returnFocus);
  useEffect(() => {
    onCloseRef.current = props.close?.onClose;
    returnRef.current = props.returnFocus;
  });
  const initialFocus = props.initialFocus;
  const modal = props.modal !== false;
  const isFront = props.isFront === true;
  const around = modal ? undefined : props.around;

  useEffect(() => {
    const panel = panelRef.current;
    if (panel === null) return;
    return holdDialog({
      panel,
      around: around?.current ?? null,
      modal,
      isFront,
      designated: initialFocus?.current ?? null,
      closer: () => onCloseRef.current,
      returnTo: () => returnRef.current?.() ?? null,
      page: document,
    });
  }, [initialFocus, around, modal, isFront]);

  useEffect(() => (modal ? openSheet() : undefined), [modal]);

  useEffect(() => {
    if (panelRef.current !== null) keepFocus(panelRef.current, document);
  });

  useEffect(() => {
    const panel = panelRef.current;
    return panel === null ? undefined : watchFocus(panel, document);
  }, []);

  return (
    <div className={props.veilClassName}>
      {props.close === undefined || !modal ? null : (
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
        aria-modal={modal ? true : undefined}
        data-front={isFront ? "" : undefined}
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
