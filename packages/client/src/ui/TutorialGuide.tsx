import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "../game/motion";
import { FRAME } from "../game/tutorialFrame";
import { SWIM, addSwim, endSwim, guideSpot } from "../game/tutorialGuide";
import type { Swim, SwimsAfter } from "../game/tutorialGuide";

type Swims = readonly Swim<Element>[];

/** Où se tient le guide de l'élément touché, lu dans sa feuille (`ui/TutorialLayer.css`). */
function spotOf(framed: Element, event: PointerEvent) {
  const box = framed.getBoundingClientRect();
  return guideSpot(
    { left: box.left + framed.clientLeft, top: box.top + framed.clientTop },
    getComputedStyle(framed, "::after"),
    { x: event.clientX, y: event.clientY },
  );
}

/**
 * Le guide du tuto qui file quand on touche l'élément qu'il montre (ADR 0137) : la petite
 * bactérie part de sa place exacte, d'un coup de flagelle, en laissant trois bulles ; sa place
 * reste vide le temps de la nage. « Réduire les animations » : elle reste où elle est. Rien ne
 * capte un toucher, rien n'empêche le geste.
 */
export function TutorialGuide() {
  const swims = useRef<Swims>([]);
  const [shown, setShown] = useState<Swims>([]);
  const next = useRef(0);
  const settle = (after: SwimsAfter<Element>) => {
    after.free?.removeAttribute(SWIM);
    swims.current = after.swims;
    setShown(after.swims);
  };
  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      if (reducedMotion() || !(event.target instanceof Element)) return;
      const framed = event.target.closest(`[${FRAME}]`);
      if (framed === null) return;
      next.current += 1;
      const swim = { id: next.current, element: framed, ...spotOf(framed, event) };
      framed.setAttribute(SWIM, "");
      settle(addSwim(swims.current, swim));
    };
    document.addEventListener("pointerdown", onPointer, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer, true);
      for (const swim of swims.current) swim.element.removeAttribute(SWIM);
    };
  }, []);
  return shown.map((swim) => (
    <span
      key={swim.id}
      className="tuto-swim"
      style={{ left: swim.x, top: swim.y }}
      aria-hidden="true"
      data-testid="tuto-swim"
    >
      <span
        className="tuto-swim-cell"
        onAnimationEnd={() => {
          settle(endSwim(swims.current, swim.id));
        }}
      />
      <span className="tuto-swim-bubble" />
      <span className="tuto-swim-bubble" />
      <span className="tuto-swim-bubble" />
    </span>
  ));
}
