import { Application, Graphics, Ticker } from "pixi.js";
import { runSurface, surfaceShown } from "../game/liveView";
import { FrameClock, onReducedMotionChange, reducedMotion, runFrame } from "../game/motion";
import { sharpness } from "../game/readyBoard";
import type { LiveState } from "../game/liveView";

/**
 * Pose une planche PixiJS dans `element` et la redessine à chaque image avec `draw`. Rend la
 * fonction qui la retire. Commun aux trois planches vivantes : la cellule, la goutte, l'océan.
 * `onState` dit quand la planche fixe doit prendre sa place (voir `game/liveView.ts`).
 *
 * `draw` reçoit l'heure du dessin, en millisecondes, et dit si la planche est immobile. Quand
 * le joueur demande moins d'animations (charte G-53), l'heure est figée, et la planche n'est
 * redessinée et repeinte que si le contenu de `inputs()` (ce qu'elle montre) ou sa taille
 * changent, quand elle est remontrée, ou quand la carte graphique rend son contexte. PixiJS ne
 * repeint plus de lui-même : la boucle repeint après chaque dessin.
 */
export function mountPixi(
  element: HTMLElement,
  onState: (state: LiveState) => void,
  inputs: () => unknown,
  draw: (app: Application, graphics: Graphics, time: number, still: boolean) => void,
): () => void {
  const app = new Application();
  const graphics = new Graphics();
  // Notre boucle : PixiJS ne repeint pas de lui-même (autoStart: false), elle décide quand.
  const loop = new Ticker();
  const clock = new FrameClock();
  // Une seule image, mise à jour en place : la boucle ne crée rien à chaque image (règle F-16).
  const moment = {
    now: 0,
    still: reducedMotion(),
    inputs: undefined as unknown,
    width: 0,
    height: 0,
  };
  const stopListening = onReducedMotionChange((reduced) => {
    moment.still = reduced;
  });

  const start = async (broke: () => void): Promise<EventTarget> => {
    await app.init({
      resizeTo: element,
      autoStart: false,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      resolution: sharpness(),
    });
    element.appendChild(app.canvas);
    app.stage.addChild(graphics);
    // La carte graphique rend son contexte : on redessine.
    app.canvas.addEventListener("webglcontextrestored", () => {
      clock.invalidate();
    });
    const paint = (time: number): void => {
      draw(app, graphics, time, moment.still);
    };
    const present = (): void => {
      app.render();
    };
    // Le style calculé suit l'élément de lui-même : on le demande une fois.
    const style = window.getComputedStyle(element);
    loop.add(() => {
      // Cachée, retirée ou seulement invisible, une lame ne dessine rien : PixiJS ne doit pas
      // rejouer un ancien dessin. Créée cachée, elle n'a pas encore de taille.
      graphics.visible = clock.visible(surfaceShown(element, style));
      if (!graphics.visible) return;
      if (app.screen.width !== element.clientWidth || app.screen.height !== element.clientHeight) {
        app.resize();
      }
      moment.now = performance.now();
      moment.inputs = inputs();
      moment.width = app.screen.width;
      moment.height = app.screen.height;
      try {
        runFrame(clock, moment, paint, present);
      } catch {
        // Réparé : le dessin s'arrête, la planche fixe prend sa place.
        loop.stop();
        broke();
      }
    });
    loop.start();
    return app.canvas;
  };

  const unmount = runSurface(
    {
      start,
      // On ne détruit que le canevas. `destroy(true)` vidait aussi les réserves que PixiJS
      // partage entre toutes les lames, et la lame voisine plantait en redessinant.
      stop: () => {
        loop.destroy();
        app.destroy({ removeView: true });
      },
    },
    onState,
  );
  return () => {
    stopListening();
    unmount();
  };
}
