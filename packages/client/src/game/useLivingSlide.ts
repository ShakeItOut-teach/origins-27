import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { createPart } from "./lazyPart";
import type { LivingSlide } from "./livingSlide";
import { useStillness } from "./useStillness";

const living = createPart(() => import("./livingSlide").then((module) => module.startLiving));

export function useLivingSlide(
  plate: RefObject<HTMLElement | null>,
  on: boolean,
  seats: string,
): void {
  const isStill = useStillness();
  const slide = useRef<LivingSlide | null>(null);
  const latest = useRef(on);
  const isWanted = !isStill && seats !== "";
  useEffect(() => {
    const element = plate.current;
    if (!isWanted || element === null) return undefined;
    let isGone = false;
    void living.start().then(() => {
      const part = living.read();
      if (isGone || part.status !== "ready") return;
      slide.current = part.value(element);
      slide.current.set(latest.current);
    });
    return () => {
      isGone = true;
      slide.current?.stop();
      slide.current = null;
    };
  }, [plate, isWanted]);
  useEffect(() => {
    latest.current = on;
    slide.current?.set(on);
  }, [on, seats]);
}
