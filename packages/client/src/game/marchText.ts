import { enMarchesPage, frMarchesPage } from "@o27/data/marches";
import type { MarchTextKey } from "@o27/data/marches";
import { pickText } from "./text";
import type { Lang, WordSets } from "./text";

const PAGE_TEXTS: WordSets<MarchTextKey> = {
  fr: { simple: frMarchesPage, terms: {} },
  en: { simple: enMarchesPage, terms: {} },
};

export const marchText = (lang: Lang, key: MarchTextKey): string =>
  pickText(PAGE_TEXTS, lang, key, false);
