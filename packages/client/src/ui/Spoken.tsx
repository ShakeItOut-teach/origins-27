import { useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import type { Language } from "../game/language";
import type { Lang } from "../game/text";

export type Speech = Pick<Language, "lang" | "subscribe">;
export type SpokenPage = (lang: Lang) => ReactNode;

export function Spoken(props: { readonly language: Speech; readonly page: SpokenPage }) {
  const { language, page } = props;
  return page(useSyncExternalStore(language.subscribe, language.lang, language.lang));
}
