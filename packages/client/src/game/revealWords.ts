import type { TextKey } from "@o27/data";
import type { Reveal } from "./heroReveal";
import { heroName, rarityName, rarityOf } from "./heroView";
import { isUnlocked } from "./revealKind";
import { fillText, translate } from "./text";
import type { Lang } from "./text";

export function revealWord(lang: Lang, reveal: Reveal): string {
  const key = ((): TextKey => {
    if (reveal.kind === "cells") return "hero.essences";
    if (isUnlocked(reveal)) return "hero.unlocked";
    return reveal.full ? "hero.starsMax" : "hero.alreadyYours";
  })();
  return translate(lang, key);
}

export function revealSaid(lang: Lang, reveal: Reveal): string {
  const name = heroName(lang, reveal.hero);
  if (reveal.full || !reveal.gauged)
    return fillText(translate(lang, reveal.full ? "hero.gotFull" : "hero.gotCells"), {
      n: reveal.cells,
      name,
    });
  if (!isUnlocked(reveal))
    return fillText(
      translate(lang, reveal.known ? "hero.saidEssencesKnown" : "hero.saidEssences"),
      {
        n: reveal.cells,
        name,
        gathered: reveal.gathered,
        max: reveal.need,
      },
    );
  return fillText(translate(lang, "hero.saidUnlocked"), {
    name,
    rarity: rarityName(lang, rarityOf(reveal.hero)),
  });
}
