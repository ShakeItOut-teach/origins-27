import { useEffect, useRef, useState } from "react";
import type { LiveState } from "../game/liveView";
import type { Lang } from "../game/text";
import { StillPlate } from "../ui/StillPlate";
import { drawScene, makeDecor } from "./draw";
import type { Ripple, Scene } from "./draw";
import { drawPredator } from "./oceanLife";
import { reducedMotion, touchRipples } from "../game/motion";
import { mountPixi } from "./pixiHost";

interface Props {
  readonly scene: Scene;
  readonly label: string;
  /** Absent, la cellule ne se touche pas : elle est figée (l'écran de fermeture). */
  readonly onTap?: () => void;
  readonly lang: Lang;
}

/** La lame de microscope : la cellule vivante, qui réagit au toucher. */
export function CellCanvas({ scene, label, onTap, lang }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const sceneRef = useRef(scene);
  const tapRef = useRef(onTap);
  const [look, setLook] = useState<LiveState>("live");
  sceneRef.current = scene;
  tapRef.current = onTap;

  useEffect(() => {
    const element = host.current;
    if (element === null) return;

    let ripples: Ripple[] = [];
    let pulse = 0;
    let decor = makeDecor(sceneRef.current.seed);
    let decorSeed = sceneRef.current.seed;

    const onPointer = (event: PointerEvent): void => {
      if (tapRef.current === undefined) return;
      const box = element.getBoundingClientRect();
      const still = reducedMotion();
      const born = performance.now();
      ripples = touchRipples(
        ripples,
        { x: event.clientX - box.left, y: event.clientY - box.top, born },
        still,
      );
      pulse = still ? 0 : 1;
      tapRef.current();
    };
    element.addEventListener("pointerdown", onPointer);

    // Ce que la planche montre : immobile, elle ne se redessine que s'il change (charte G-53).
    const inputs = (): unknown => sceneRef.current;

    const unmount = mountPixi(element, setLook, inputs, (app, graphics, now, still) => {
      const current = sceneRef.current;
      if (current.seed !== decorSeed) {
        decor = makeDecor(current.seed);
        decorSeed = current.seed;
      }
      pulse = still ? 0 : pulse * 0.9;
      // Immobile, la planche ne montre ni ronds dans l'eau ni pulsation (charte G-53).
      ripples = still ? [] : ripples.filter((ripple) => now - ripple.born < 600);
      const seconds = now / 1000;
      drawScene(
        graphics,
        app.screen.width,
        app.screen.height,
        seconds,
        now,
        current,
        decor,
        ripples,
        still ? 0 : pulse,
      );
      // Le compagnon tourne lentement autour de la cellule ; adulte, il est plus grand.
      const pet = current.companion;
      if (pet !== null) {
        const unit = Math.min(app.screen.width, app.screen.height);
        const turn = seconds * 0.18;
        drawPredator(
          graphics,
          {
            x: app.screen.width / 2 + Math.cos(turn) * unit * 0.36,
            y: app.screen.height / 2 + Math.sin(turn) * unit * 0.33,
          },
          unit * (0.028 + 0.009 * pet.stage),
          pet.species,
          0.95,
          seconds,
          ((turn + Math.PI / 2) / (Math.PI * 2)) % 1,
          pet.hue,
        );
      }
    });

    return () => {
      element.removeEventListener("pointerdown", onPointer);
      unmount();
    };
  }, []);

  return (
    <>
      <div
        ref={host}
        className="lens-canvas"
        role={onTap === undefined ? "img" : "button"}
        tabIndex={onTap === undefined ? undefined : 0}
        aria-label={label}
        data-testid="cell"
        hidden={look === "still"}
        onKeyDown={(event) => {
          if (onTap !== undefined && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            onTap();
          }
        }}
      />
      {look === "still" && (
        <StillPlate
          gap={{ kind: "failed" }}
          lang={lang}
          {...(onTap === undefined ? {} : { tap: { label, onTap } })}
        />
      )}
    </>
  );
}
