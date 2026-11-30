import { Application, Graphics } from "pixi.js";

/**
 * Pose une planche PixiJS dans `element` et la redessine à chaque image avec `draw`. Rend la
 * fonction qui la retire. Commun aux trois planches vivantes : la cellule, la goutte, l'océan.
 */
export function mountPixi(
  element: HTMLElement,
  draw: (app: Application, graphics: Graphics) => void,
): () => void {
  const app = new Application();
  const graphics = new Graphics();
  let disposed = false;
  let ready = false;

  void app
    .init({
      resizeTo: element,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio, 2),
    })
    .then(() => {
      if (disposed) {
        app.destroy({ removeView: true });
        return;
      }
      ready = true;
      element.appendChild(app.canvas);
      app.stage.addChild(graphics);
      app.ticker.add(() => {
        // Cachée, une lame ne dessine rien : PixiJS ne doit pas rejouer un ancien dessin.
        // Créée cachée, elle n'a pas encore de taille.
        graphics.visible = element.offsetParent !== null;
        if (!graphics.visible) return;
        if (
          app.screen.width !== element.clientWidth ||
          app.screen.height !== element.clientHeight
        ) {
          app.resize();
        }
        draw(app, graphics);
      });
    });

  return () => {
    disposed = true;
    // On ne détruit que le canevas. `destroy(true)` vidait aussi les réserves que PixiJS
    // partage entre toutes les lames, et la lame voisine plantait en redessinant.
    if (ready) app.destroy({ removeView: true });
  };
}
