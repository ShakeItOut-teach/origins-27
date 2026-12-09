/**
 * Le zoom à deux doigts (ADR 0088). Dans l'application installée, il gênait le jeu : il y est
 * coupé, et « Ma partie » permet de le rallumer. Dans le navigateur, on n'y touche pas.
 * Le choix est gardé sur l'appareil ; une valeur absente ou abîmée vaut « pas de choix ».
 */
export const PINCH_KEY = "o27.zoom.v1";

type Shelf = Pick<Storage, "getItem" | "setItem">;

/** `true` rallumé, `false` coupé, `null` si le joueur n'a rien choisi. */
export function readPinch(storage: Shelf): boolean | null {
  let saved: string | null;
  try {
    saved = storage.getItem(PINCH_KEY);
  } catch {
    return null;
  }
  if (saved === "on") return true;
  if (saved === "off") return false;
  return null;
}

/** `false` si l'appareil refuse d'écrire. */
export function savePinch(storage: Shelf, allowed: boolean): boolean {
  try {
    storage.setItem(PINCH_KEY, allowed ? "on" : "off");
    return true;
  } catch {
    return false;
  }
}

/** Dans le navigateur, toujours ; dans l'application, seulement si le joueur l'a rallumé. */
export function pinchAllowed(installed: boolean, saved: boolean | null): boolean {
  return !installed || saved === true;
}

/** Ce que dit la balise `viewport` de la page : celle d'index.html, plus le refus du zoom. */
export function viewportContent(allowed: boolean): string {
  const base = "width=device-width, initial-scale=1, viewport-fit=cover";
  return allowed ? base : `${base}, maximum-scale=1, user-scalable=no`;
}

/** Le réglage partagé entre « Ma partie » et la page, qui l'applique. */
export interface PinchSetting {
  /** Le jeu tourne-t-il comme une application installée ? Le réglage n'a de sens que là. */
  readonly installed: boolean;
  readonly get: () => boolean;
  readonly set: (allowed: boolean) => void;
  readonly subscribe: (listener: () => void) => () => void;
}

/** `apply` met la page d'accord avec le réglage : à l'ouverture, puis à chaque changement. */
export function createPinchSetting(
  storage: Shelf | null,
  installed: boolean,
  apply: (allowed: boolean) => void,
): PinchSetting {
  let current = pinchAllowed(installed, storage === null ? null : readPinch(storage));
  const listeners = new Set<() => void>();
  apply(current);
  return {
    installed,
    get: () => current,
    set(allowed) {
      current = allowed;
      if (storage !== null) savePinch(storage, allowed);
      apply(allowed);
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

let shared: PinchSetting = createPinchSetting(null, false, () => undefined);

/** Au démarrage : le réglage est lu sur cet appareil et appliqué à la page. */
export function keepPinchSettingOn(
  storage: Shelf | null,
  installed: boolean,
  apply: (allowed: boolean) => void,
): void {
  shared = createPinchSetting(storage, installed, apply);
}

export function pinchSetting(): PinchSetting {
  return shared;
}
