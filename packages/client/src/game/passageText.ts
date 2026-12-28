import { enPassage, frPassage } from "@o27/data";
import type { PassageTextKey } from "@o27/data";
import { fillText } from "./text";
import type { Lang } from "./text";

export type PassageSide = "app" | "browser";

const TEXTS: Readonly<Record<Lang, Readonly<Record<PassageTextKey, string>>>> = {
  fr: frPassage,
  en: enPassage,
};

export const otherSide = (side: PassageSide): PassageSide => (side === "app" ? "browser" : "app");

export interface PassageWords {
  readonly lang: Lang;
  readonly side: PassageSide;
}

export function passageText(
  { lang, side }: PassageWords,
  key: PassageTextKey,
  holes: Readonly<Record<string, string | number>> = {},
): string {
  const texts = TEXTS[lang];
  const there = otherSide(side);
  return fillText(texts[key], {
    here: texts[`passage.${side}.this`],
    there: texts[`passage.${there}.the`],
    There: texts[`passage.${there}.The`],
    of: texts[`passage.${there}.of`],
    ...holes,
  });
}
