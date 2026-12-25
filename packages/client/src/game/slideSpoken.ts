import type { Movable, Place } from "./slidePlace";
import { fillText, translate } from "./text";
import type { Lang } from "./text";

const percent = (part: number): number => Math.round(part * 100);

export function placeSpoken(lang: Lang, { x, y }: Place): string {
  return fillText(translate(lang, "slide.at"), { x: percent(x), y: percent(y) });
}

export function settledSpoken(lang: Lang, id: Movable, place: Place): string {
  return fillText(translate(lang, "slide.settled"), {
    o: translate(lang, `organelle.${id}.name`),
    at: placeSpoken(lang, place),
  });
}
