import { HEROES } from "@o27/data";
import type { TextKey } from "@o27/data";
import type { Reveal } from "../game/heroReveal";
import { heroName, rarityOf } from "../game/heroView";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { HeroPlate } from "./HeroPlate";
import { LineIcon } from "./LineIcon";

/** La ligne sous le nom : ce que ce coffre a fait pour ce héros. */
function lineOf(reveal: Reveal, lang: Lang): string {
  const t = (key: TextKey): string => translate(lang, key);
  const name = heroName(lang, reveal.hero);
  switch (reveal.kind) {
    case "new":
      return t("hero.newHero");
    case "star":
      return t("hero.newStar")
        .replace("{n}", String(reveal.stars))
        .replace("{max}", String(HEROES.maxStars));
    case "amber":
      return t("hero.dupAmber").replace("{n}", String(reveal.amber));
    case "formed":
      return t("hero.formed").replace("{name}", name);
    case "cells":
      return t("hero.gotCells").replace("{n}", String(reveal.cells)).replace("{name}", name);
  }
}

/**
 * Ce qui sort d'une capsule (ADR 0139) : la carte se retourne, avec le cadre et la lueur de la
 * couleur de sa rareté, et le nom de la rareté écrit. Des cellules montrent où en est le héros.
 */
export function RevealCard({ reveal, lang }: { readonly reveal: Reveal; readonly lang: Lang }) {
  const t = (key: TextKey): string => translate(lang, key);
  const rarity = rarityOf(reveal.hero);
  return (
    <div
      className={`reveal-card rarity-${rarity} is-${reveal.kind}`}
      data-testid="reveal-card"
      data-kind={reveal.kind}
    >
      <HeroPlate hero={reveal.hero} lang={lang} />
      <strong>{heroName(lang, reveal.hero)}</strong>
      <span>{lineOf(reveal, lang)}</span>
      {reveal.kind === "cells" && (
        <span className="reveal-cells">
          <LineIcon name="heroCells" size={16} />
          {t("hero.cellsOf")
            .replace("{n}", String(reveal.gathered))
            .replace("{max}", String(reveal.need))}
        </span>
      )}
      {reveal.guaranteed && <span className="reveal-flag">{t("hero.guaranteedHit")}</span>}
    </div>
  );
}
