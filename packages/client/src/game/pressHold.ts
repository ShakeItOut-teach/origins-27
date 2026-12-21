/**
 * L'appui long sur la lame (ADR 0137) : un doigt gardé sur place un peu moins d'une demi-seconde
 * soulève un organite, ou ouvre le menu du noyau. Un doigt qui bouge avant reste un défilement de
 * la page ; un doigt levé avant reste un toucher. Le clic qui suit un appui long n'ouvre rien.
 * Sans React et sans minuterie à lui : l'attente est passée, pour que les essais n'attendent pas.
 */
import { NAME_PRESS_MS, slid } from "./glyphName";

/** Le temps d'appui : le même que celui qui montre le nom d'une icône (ADR 0089). */
export const HOLD_MS = NAME_PRESS_MS;

/** Attend `ms`, puis appelle `then` ; rend de quoi annuler l'attente. */
export type Wait = (ms: number, then: () => void) => () => void;

/** L'attente du navigateur. */
export const browserWait: Wait = (ms, then) => {
  const timer = window.setTimeout(then, ms);
  return () => {
    window.clearTimeout(timer);
  };
};

export interface PressHold {
  /** Le doigt posé : l'attente commence. */
  readonly down: (x: number, y: number) => void;
  /** Le doigt bouge : au-delà du seuil, ce n'est plus un appui long, c'est un défilement. */
  readonly move: (x: number, y: number) => void;
  /** Le doigt levé, ou le geste repris par le navigateur : l'attente s'arrête. */
  readonly up: () => void;
  /** Le clic qui suit : `true` s'il vient d'un appui long, et ne doit alors rien ouvrir. */
  readonly swallow: () => boolean;
  /**
   * Le menu contextuel arrive (clic droit, touche Menu, ou l'appui long d'Android, qui l'envoie
   * aussi) : l'attente s'arrête, et `true` dit que l'appui long de ce doigt a déjà ouvert, pour
   * ne pas ouvrir deux fois. Le drapeau tombe quand le doigt se lève.
   */
  readonly menu: () => boolean;
}

export function pressHold(wait: Wait, onHold: () => void): PressHold {
  let cancel: (() => void) | null = null;
  let from = { x: 0, y: 0 };
  let held = false;
  /** L'appui long de ce doigt a ouvert : un menu contextuel qui suit n'ouvre rien de plus. */
  let opened = false;
  const stop = (): void => {
    cancel?.();
    cancel = null;
  };
  return {
    down: (x, y) => {
      stop();
      // Un nouveau doigt efface l'appui d'avant : son clic, s'il n'est jamais venu, est oublié.
      held = false;
      opened = false;
      from = { x, y };
      cancel = wait(HOLD_MS, () => {
        cancel = null;
        held = true;
        opened = true;
        onHold();
      });
    },
    move: (x, y) => {
      if (cancel !== null && slid(from.x, from.y, x, y)) stop();
    },
    up: () => {
      stop();
      opened = false;
    },
    swallow: () => {
      const was = held;
      held = false;
      return was;
    },
    menu: () => {
      stop();
      return opened;
    },
  };
}
