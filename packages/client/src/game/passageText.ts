import { enPassage, frPassage } from "@o27/data";
import type { PassageTextKey } from "@o27/data";
import { fillText } from "./text";
import type { Lang } from "./text";

const TEXTS: Readonly<Record<Lang, Readonly<Record<PassageTextKey, string>>>> = {
  fr: frPassage,
  en: enPassage,
};

export function passageText(
  lang: Lang,
  key: PassageTextKey,
  holes: Readonly<Record<string, string | number>> = {},
): string {
  return fillText(TEXTS[lang][key], holes);
}
