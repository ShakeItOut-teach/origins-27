import { enPassageEntry, frPassageEntry } from "@o27/data";
import type { PassageEntryKey } from "@o27/data";
import type { Lang } from "./text";

export const passageEntryText = (lang: Lang, key: PassageEntryKey): string =>
  (lang === "fr" ? frPassageEntry : enPassageEntry)[key];
