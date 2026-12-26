import type { BoostChoice } from "@o27/core";
import { fillText, formatDuration, translate } from "./text";
import type { Lang } from "./text";

export const boostWords = ({ goal, savedMs }: BoostChoice, lang: Lang): string =>
  goal === "finish"
    ? translate(lang, "action.finish")
    : fillText(translate(lang, "action.boost"), { t: formatDuration(savedMs, lang) });
