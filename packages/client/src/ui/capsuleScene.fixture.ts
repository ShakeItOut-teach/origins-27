import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { CapsuleSteps } from "../game/capsuleSteps";
import type { Reveal } from "../game/heroReveal";
import { CapsuleScene } from "./CapsuleScene";

const nothing = (): void => undefined;

export function sceneOf(reveal: Reveal, steps: Partial<CapsuleSteps> = {}, total = 3): string {
  const run = {
    steps: { index: 0, moment: "open" as const, chain: false, done: false, ...steps },
    calm: false,
    next: nothing,
    chain: nothing,
    touch: nothing,
    end: nothing,
  };
  const egg = { current: null };
  return renderToStaticMarkup(createElement(CapsuleScene, { run, reveal, total, lang: "fr", egg }));
}
