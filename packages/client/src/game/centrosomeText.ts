import type { TextKey } from "@o27/data";
import { enCentrosomePage, frCentrosomePage } from "@o27/data/centrosome";
import type { CentrosomeTextKey } from "@o27/data/centrosome";
import { isScience, pickText, translate } from "./text";
import type { Lang, WordSets } from "./text";

export type PageTextKey = TextKey | CentrosomeTextKey;

const PAGE_TEXTS: WordSets<CentrosomeTextKey> = {
  fr: { simple: frCentrosomePage, terms: {} },
  en: { simple: enCentrosomePage, terms: {} },
};

const isPageKey = (key: PageTextKey): key is CentrosomeTextKey => key in frCentrosomePage;

export function centrosomeText(lang: Lang, key: PageTextKey): string {
  return isPageKey(key) ? pickText(PAGE_TEXTS, lang, key, isScience()) : translate(lang, key);
}
