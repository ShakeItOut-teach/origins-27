import { recordCrash } from "./crash";

/** Ce que montre une planche vivante : elle s'anime, ou la planche fixe tient sa place. */
export type LiveState = "live" | "still";

/** Ce qui dessine une planche vivante (PixiJS), vu de loin. */
export interface Surface {
  /**
   * Démarre le dessin ; rend le canevas, qui annonce la perte et le retour du contexte WebGL.
   * `broke` est appelé si le dessin d'une image lève une erreur ; le dessin s'est alors arrêté.
   */
  readonly start: (broke: () => void) => Promise<EventTarget>;
  /** Retire le dessin et son canevas. */
  readonly stop: () => void;
}

/**
 * Fait vivre une planche, et dit quand la planche fixe doit prendre sa place : PixiJS n'a pas
 * pu démarrer, son dessin a levé une erreur, ou le navigateur a repris le contexte WebGL
 * (fréquent sur téléphone, quand la mémoire manque). Dans ce dernier cas, PixiJS sait
 * reconstruire son dessin quand le contexte revient : la planche revit alors d'elle-même.
 * Rend la fonction qui retire la planche.
 */
export function runSurface(surface: Surface, onState: (state: LiveState) => void): () => void {
  let disposed = false;
  let canvas: EventTarget | null = null;
  const still = (code: "webgl_perdu" | "dessin_casse"): void => {
    recordCrash(code);
    if (!disposed) onState("still");
  };
  const lost = (): void => {
    still("webgl_perdu");
  };
  const restored = (): void => {
    if (!disposed) onState("live");
  };

  surface
    .start(() => {
      still("dessin_casse");
    })
    .then(
      (started) => {
        if (disposed) {
          surface.stop();
          return;
        }
        canvas = started;
        started.addEventListener("webglcontextlost", lost);
        started.addEventListener("webglcontextrestored", restored);
        onState("live");
      },
      () => {
        // Réparé : la planche fixe prend la place de la planche vivante.
        recordCrash("pixi_init");
        if (!disposed) onState("still");
      },
    );

  return () => {
    disposed = true;
    if (canvas === null) return;
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", restored);
    surface.stop();
  };
}

/** Ce qu'une lame regarde de son élément pour savoir s'il se voit. */
interface Placed {
  readonly offsetParent: object | null;
  readonly checkVisibility?: (options: { readonly visibilityProperty: boolean }) => boolean;
}

/**
 * Une lame cachée ne dessine rien (règle F-16). Cachée : retirée (`display: none`), ou
 * seulement invisible (`visibility: hidden`) comme la cellule au téléphone quand un autre
 * onglet est ouvert (ADR 0062). Un navigateur sans `checkVisibility` ne voit que la première.
 */
export function surfaceShown(element: Placed): boolean {
  return element.checkVisibility?.({ visibilityProperty: true }) ?? element.offsetParent !== null;
}
