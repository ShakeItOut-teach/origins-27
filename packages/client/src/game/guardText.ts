import { en, enScience, fr, frScience } from "@o27/data";
import type { TextKey } from "@o27/data";
import { enGuard, frGuard } from "@o27/data/guard";
import type { GuardTextKey } from "@o27/data/guard";
import { isScience, pickText } from "./text";
import type { Lang, WordSets } from "./text";

export type GuardKey = TextKey | GuardTextKey;

const GUARD_TEXTS: WordSets<GuardKey> = {
  fr: { simple: { ...fr, ...frGuard }, terms: frScience },
  en: { simple: { ...en, ...enGuard }, terms: enScience },
};

export function guardScreenText(lang: Lang, key: GuardKey, real: boolean = isScience()): string {
  return pickText(GUARD_TEXTS, lang, key, real);
}
