import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPart } from "../game/lazyPart";
import { reducedMotion } from "../game/motion";
import { FRAME } from "../game/tutorialFrame";
import { SWIM, addSwim, endSwim, guideSpot } from "../game/tutorialGuide";
import type { Swim, SwimsAfter } from "../game/tutorialGuide";

type Swims = readonly Swim<Element>[];

/**
 * Le dessin du guide et sa nage se chargent à la demande, dès que la couche du tuto paraît
 * (règle F-15) : le premier chargement n'en porte rien.
 */
const artPart = createPart(() =>
  import("./TutorialGuideArt").then((module) => module.TutorialGuideArt),
);

/** Où se tient le guide de l'élément touché, lu dans sa feuille (`ui/TutorialGuideArt.css`). */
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
 * capte un toucher, rien n'empêche le geste. Tant que son dessin n'est pas chargé, seul le cadre
 * montre l'élément.
 */
export function TutorialGuide() {
  const swims = useRef<Swims>([]);
  const [shown, setShown] = useState<Swims>([]);
  const next = useRef(0);
  const part = useSyncExternalStore(artPart.subscribe, artPart.read, artPart.read);
  const settle = (after: SwimsAfter<Element>) => {
    after.free?.removeAttribute(SWIM);
    swims.current = after.swims;
    setShown(after.swims);
  };
  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      if (reducedMotion() || !(event.target instanceof Element)) return;
      if (artPart.read().status !== "ready") return;
      const framed = event.target.closest(`[${FRAME}]`);
      if (framed === null) return;
      next.current += 1;
      const turn = getComputedStyle(framed).getPropertyValue("--tuto-guide-turn").trim();
      const swim = { id: next.current, element: framed, turn, ...spotOf(framed, event) };
      framed.setAttribute(SWIM, "");
      settle(addSwim(swims.current, swim));
    };
    void artPart.start();
    document.addEventListener("pointerdown", onPointer, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer, true);
      for (const swim of swims.current) swim.element.removeAttribute(SWIM);
    };
  }, []);
  if (part.status !== "ready") return null;
  const Art = part.value;
  return (
    <Art
      shown={shown}
      onEnd={(id) => {
        settle(endSwim(swims.current, id));
      }}
    />
  );
}
