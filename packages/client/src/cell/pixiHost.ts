import { Application, Graphics } from "pixi.js";
import { runSurface, surfaceShown } from "../game/liveView";
import type { LiveState } from "../game/liveView";

/**
 * Pose une planche PixiJS dans `element` et la redessine à chaque image avec `draw`. Rend la
 * fonction qui la retire. Commun aux trois planches vivantes : la cellule, la goutte, l'océan.
 * `onState` dit quand la planche fixe doit prendre sa place (voir `game/liveView.ts`).
 */
export function mountPixi(
  element: HTMLElement,
  onState: (state: LiveState) => void,
  draw: (app: Application, graphics: Graphics) => void,
): () => void {
  const app = new Application();
  const graphics = new Graphics();

  const start = async (broke: () => void): Promise<EventTarget> => {
    await app.init({
      resizeTo: element,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio, 2),
    });
    element.appendChild(app.canvas);
    app.stage.addChild(graphics);
    // Le style calculé suit l'élément de lui-même : on le demande une fois.
    const style = window.getComputedStyle(element);
    app.ticker.add(() => {
      // Cachée, retirée ou seulement invisible, une lame ne dessine rien : PixiJS ne doit pas
      // rejouer un ancien dessin. Créée cachée, elle n'a pas encore de taille.
      graphics.visible = surfaceShown(element, style);
      if (!graphics.visible) return;
      if (app.screen.width !== element.clientWidth || app.screen.height !== element.clientHeight) {
        app.resize();
      }
      try {
        draw(app, graphics);
      } catch {
        // Réparé : le dessin s'arrête, la planche fixe prend sa place.
        app.ticker.stop();
        broke();
      }
    });
    return app.canvas;
  };

  return runSurface(
    {
      start,
      // On ne détruit que le canevas. `destroy(true)` vidait aussi les réserves que PixiJS
      // partage entre toutes les lames, et la lame voisine plantait en redessinant.
      stop: () => {
        app.destroy({ removeView: true });
      },
    },
    onState,
  );
}
