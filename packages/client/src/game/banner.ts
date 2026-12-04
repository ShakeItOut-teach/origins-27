/** Les noms des bannières d'alliance, tels qu'on les lit à côté des noms des joueurs. */
import type { BannerId } from "@o27/data";
import { translate } from "./text";
import type { Lang } from "./text";

/** Le sigle d'une bannière, entre crochets, comme on le lit à côté des noms. */
export function bannerTag(banner: BannerId): string {
  return `[${banner.toUpperCase()}]`;
}

/** Le sigle et le nom d'une bannière. */
export function bannerLabel(lang: Lang, banner: BannerId): string {
  return `${bannerTag(banner)} ${translate(lang, `banner.${banner}.name`)}`;
}
