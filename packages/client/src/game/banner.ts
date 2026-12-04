/** Les noms des bannières d'alliance, tels qu'on les lit à côté des noms des joueurs. */
import type { BannerId } from "@o27/data";
import { translate } from "./text";
import type { Lang } from "./text";

/** Le sigle d'une bannière, entre crochets, comme on le lit à côté des noms : « [KRK] ». */
export function bannerTag(lang: Lang, banner: BannerId): string {
  return translate(lang, "banner.tag").replace("{tag}", banner.toUpperCase());
}

/** Le sigle et le nom d'une bannière : « [KRK] Le Kraken ». */
export function bannerLabel(lang: Lang, banner: BannerId): string {
  return translate(lang, "banner.label")
    .replace("{tag}", bannerTag(lang, banner))
    .replace("{name}", translate(lang, `banner.${banner}.name`));
}
