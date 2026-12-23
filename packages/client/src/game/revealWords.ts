import { HEROES } from "@o27/data";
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
    return reveal.amber > 0 ? "hero.amberWon" : "hero.starWon";
  })();
  return translate(lang, key);
}

export function revealSaid(lang: Lang, reveal: Reveal): string {
  const name = heroName(lang, reveal.hero);
  if (reveal.kind === "cells")
    return fillText(translate(lang, "hero.saidEssences"), {
      n: reveal.cells,
      name,
      gathered: reveal.gathered,
      max: reveal.need,
    });
  if (isUnlocked(reveal))
    return fillText(translate(lang, "hero.saidUnlocked"), {
      name,
      rarity: rarityName(lang, rarityOf(reveal.hero)),
    });
  if (reveal.amber > 0)
    return fillText(translate(lang, "hero.saidAmber"), { name, n: reveal.amber });
  return fillText(translate(lang, "hero.saidStar"), {
    name,
    n: reveal.stars,
    max: HEROES.maxStars,
  });
}

export interface EssencePlace {
  readonly x: number;
  readonly y: number;
}

const STEP = 0.4;
const SPREAD = 2.5;
const RIM = 0.44;

export function essencePlaces(count: number): EssencePlace[] {
  const step = count > 1 ? Math.min(STEP, SPREAD / (count - 1)) : 0;
  return Array.from({ length: count }, (_, index) => {
    const angle = Math.PI / 2 + (index - (count - 1) / 2) * step;
    return { x: 0.5 + Math.cos(angle) * RIM, y: 0.5 + Math.sin(angle) * RIM };
  });
}
