import type { TextKey } from "@o27/data";
import { enGuard, frGuard } from "@o27/data/guard";
import type { GuardTextKey } from "@o27/data/guard";
import { isScience, translate } from "./text";
import type { Lang } from "./text";

export type GuardKey = TextKey | GuardTextKey;

const GUARD_TEXTS: Readonly<Record<Lang, Readonly<Record<GuardTextKey, string>>>> = {
  fr: frGuard,
  en: enGuard,
};

const isGuardKey = (key: GuardKey): key is GuardTextKey => key in frGuard;

export function guardScreenText(lang: Lang, key: GuardKey, real: boolean = isScience()): string {
  return isGuardKey(key) ? GUARD_TEXTS[lang][key] : translate(lang, key, real);
}
