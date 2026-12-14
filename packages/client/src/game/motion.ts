/**
 * « Réduire les animations » (charte G-53, règles F-11 et F-16) : le seul endroit du client qui
 * lit ce réglage du système. Les feuilles de style ont leur propre bloc ; le code passe par ici.
 */

const QUERY = "(prefers-reduced-motion: reduce)";

/** Le `matchMedia` du navigateur, s'il y en a un. */
function media(): MediaQueryList | null {
  const read = (globalThis as { matchMedia?: (query: string) => MediaQueryList }).matchMedia;
  return typeof read === "function" ? read(QUERY) : null;
}

/** Le joueur a-t-il demandé moins d'animations, en ce moment ? */
export function reducedMotion(): boolean {
  return media()?.matches === true;
}

/** Prévient quand le réglage change en cours de partie. Rend la fonction qui arrête d'écouter. */
export function onReducedMotionChange(listener: (reduced: boolean) => void): () => void {
  const list = media();
  if (list === null) return () => undefined;
  const handle = (event: MediaQueryListEvent): void => {
    listener(event.matches);
  };
  list.addEventListener("change", handle);
  return () => {
    list.removeEventListener("change", handle);
  };
}

/** Deux scènes montrent-elles la même chose ? Une comparaison du contenu, pour des données simples. */
export function sameShown(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  if (keys.length !== Object.keys(right).length) return false;
  return keys.every((key) => Object.hasOwn(right, key) && sameShown(left[key], right[key]));
}

/** Une image de la boucle : l'heure, le réglage, ce que montre la planche et sa taille. */
export interface FrameMoment {
  readonly now: number;
  readonly still: boolean;
  readonly inputs: unknown;
  readonly width: number;
  readonly height: number;
}

/**
 * Ce dont une planche se souvient de son dernier dessin. Elle est modifiée en place, sans rien
 * créer à chaque image (règle F-16).
 */
export class FrameClock {
  private still = false;
  private frozenAt = 0;
  private shown: unknown = undefined;
  private width = -1;
  private height = -1;
  private stale = true;

  /** La planche est-elle à l'écran ? Cachée, elle ne dessine rien ; remontrée, elle se redessine. */
  visible(shown: boolean): boolean {
    if (!shown) this.stale = true;
    return shown;
  }

  /** La planche doit se redessiner à la prochaine image : le contexte graphique est rendu. */
  invalidate(): void {
    this.stale = true;
  }

  /**
   * L'heure du dessin, ou `null` s'il n'y a rien à redessiner. Vivante, la planche se dessine à
   * chaque image, à l'heure qu'il est. Figée, elle garde l'heure de l'instant où elle s'est
   * figée, et ne se redessine que si ce qu'elle montre ou sa taille changent : ni ralentie, ni
   * « presque arrêtée ». Le contenu n'est comparé que quand la scène change de référence.
   */
  plan(moment: FrameMoment): number | null {
    const { now, still, inputs, width, height } = moment;
    const wasStill = this.still;
    const changed =
      this.stale ||
      width !== this.width ||
      height !== this.height ||
      (inputs !== this.shown && !sameShown(inputs, this.shown));
    this.still = still;
    this.shown = inputs;
    this.width = width;
    this.height = height;
    this.stale = false;
    if (!still) return now;
    if (!wasStill) {
      this.frozenAt = now;
      return now;
    }
    return changed ? this.frozenAt : null;
  }
}

/**
 * Une image de la boucle d'une planche : `paint` dessine, `present` montre le dessin à l'écran.
 * Figée et inchangée, la planche n'est ni redessinée ni repeinte.
 */
export function runFrame(
  clock: FrameClock,
  moment: FrameMoment,
  paint: (time: number) => void,
  present: () => void,
): void {
  const time = clock.plan(moment);
  if (time === null) return;
  paint(time);
  present();
}
