import { enAlways, frAlways } from "@o27/data";
import type { TextKey } from "@o27/data";

export type Lang = "fr" | "en";

export interface GameTexts {
  readonly simple: Readonly<Record<TextKey, string>>;
  readonly terms: Readonly<Partial<Record<TextKey, string>>>;
}

const ALWAYS: Readonly<Record<Lang, Readonly<Partial<Record<TextKey, string>>>>> = {
  fr: frAlways,
  en: enAlways,
};

const spoken = new Map<Lang, GameTexts>();

export function speak(lang: Lang, texts: GameTexts): void {
  spoken.set(lang, texts);
}

export function spokenText(lang: Lang, key: TextKey, real: boolean): string {
  const texts = spoken.get(lang);
  const text =
    texts === undefined
      ? ALWAYS[lang][key]
      : ((real ? texts.terms[key] : undefined) ?? texts.simple[key]);
  if (text === undefined) throw new Error("langue_absente");
  return text;
}
