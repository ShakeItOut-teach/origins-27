import { useEffect, useId, useRef, useState } from "react";
import type { RefObject } from "react";

/**
 * La légende d'un écran de rapports (ADR 0146, G-60), et celle de la carte (ADR 0143) : un petit
 * « ? » discret l'ouvre sur place, sans fenêtre de plus (G-18). Échap la referme et rend le focus au « ? », sans fermer la fenêtre
 * qui la porte ; le focus ne quitte jamais l'écran (F-12).
 */
export function useLegend(): {
  readonly open: boolean;
  readonly toggle: () => void;
  readonly id: string;
  readonly button: RefObject<HTMLButtonElement | null>;
  readonly panel: RefObject<HTMLDivElement | null>;
} {
  const [open, setOpen] = useState(false);
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      // La touche s'arrête ici : la fenêtre autour reste ouverte, seule la légende se ferme.
      event.stopPropagation();
      event.preventDefault();
      setOpen(false);
      button.current?.focus();
    };
    const targets: HTMLElement[] = [button.current, panel.current].filter(
      (found): found is HTMLButtonElement | HTMLDivElement => found !== null,
    );
    for (const target of targets) target.addEventListener("keydown", onKeyDown);
    return () => {
      for (const target of targets) target.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);
  return {
    open,
    toggle: () => {
      setOpen((was) => !was);
    },
    id,
    button,
    panel,
  };
}
