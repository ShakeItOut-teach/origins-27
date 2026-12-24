import { HEROES } from "@o27/data";
import { fillText, translate } from "./text";
import type { Lang } from "./text";

export function humanNote(lang: Lang): string {
  return fillText(translate(lang, "hero.helpHuman"), { n: HEROES.experience.timesHuman });
}
