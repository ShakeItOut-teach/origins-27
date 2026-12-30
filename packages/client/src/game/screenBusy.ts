/**
 * Une fenêtre est-elle déjà ouverte (G-18) ? Ce qui arrive pendant ce temps attend son tour. On
 * le lit à l'écran, comme les repères des tutos (`tutorialMarks.ts`) : toute fenêtre et toute
 * fiche passent par `ui/Dialog.tsx`, posé sur un voile (`.veil`, l'ouverture d'un coffre aussi) ;
 * les bandeaux d'une chasse, d'une perte, d'une attaque du léviathan… sont des `.loss` ; la
 * carte « À savoir » d'un tuto porte `data-tuto-know`. Une fenêtre ajoutée plus tard est vue
 * sans rien changer ici, tant qu'elle passe par ces composants.
 */
import { useEffect, useState } from "react";

const SHEET = ".veil";
const KNOW = "[data-tuto-know]";

/** Ce qui, à l'écran, est une fenêtre, une fiche ou un bandeau à lire. */
export const WINDOW_SELECTOR = `${SHEET}, .loss, ${KNOW}`;

export function pageCovered(page: Pick<Document, "querySelector" | "hidden">): boolean {
  return page.hidden || panelOpen(page) || page.querySelector(`${KNOW}, .strike`) !== null;
}

export function screenBusy(root: Pick<ParentNode, "querySelector">): boolean {
  return panelOpen(root) || root.querySelector(WINDOW_SELECTOR) !== null;
}

const PANEL_SELECTOR = `${SHEET}, [role="dialog"], [role="alertdialog"], [role="menu"], [data-sheet-wait]`;

export function panelOpen(root: Pick<ParentNode, "querySelector">): boolean {
  return root.querySelector(PANEL_SELECTOR) !== null;
}

const FRONTS = ["[data-front]", '[aria-modal="true"], .passage-page'] as const;

export function frontWindow(root: Pick<ParentNode, "querySelectorAll">): Element | null {
  const [front, usual] = FRONTS.map((selector) => [...root.querySelectorAll(selector)].at(-1));
  return front ?? usual ?? null;
}

/**
 * Suivi tant que `watching` : vrai tant qu'une fenêtre est ouverte. Sans suivi, on la suppose
 * ouverte : rien ne passe devant avant d'avoir regardé.
 */
export function useScreenBusy(watching: boolean): boolean {
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    if (!watching) {
      setBusy(true);
      return;
    }
    const look = (): void => {
      setBusy(screenBusy(document));
    };
    look();
    const watch = new MutationObserver(look);
    watch.observe(document.body, { childList: true, subtree: true });
    return () => {
      watch.disconnect();
    };
  }, [watching]);
  return busy;
}

/** Où en est une annonce : rien, due (elle attend son tour), montrée. */
export type AnnouncePhase = "idle" | "due" | "shown";

/** Une annonce due passe à « montrée » dès que l'écran est libre ; sinon elle ne bouge pas. */
export function nextPhase(phase: AnnouncePhase, busy: boolean): AnnouncePhase {
  return phase === "due" && !busy ? "shown" : phase;
}

export function useAnnounce(
  first: AnnouncePhase,
  isHeld = false,
): readonly [AnnouncePhase, (phase: AnnouncePhase) => void] {
  const [phase, setPhase] = useState<AnnouncePhase>(first);
  const busy = useScreenBusy(phase === "due" && !isHeld);
  useEffect(() => {
    setPhase((now) => nextPhase(now, busy || isHeld));
  }, [busy, isHeld, phase]);
  return [phase, setPhase];
}
