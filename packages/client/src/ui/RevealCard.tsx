import type { Reveal } from "../game/heroReveal";
import { revealFacts } from "../game/heroFacts";
import { heroName, rarityOf } from "../game/heroView";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { HeroPlate } from "./HeroPlate";

/**
 * Ce qui sort d'une capsule (ADR 0139) : la carte se retourne, dans le cadre de la couleur de sa
 * rareté, sans halo (G-30), et le nom de la rareté écrit. Dessous, en icônes et en chiffres (G-60) :
 * ce que le coffre a fait pour ce héros, le rang du coffre, ses accélérateurs, le garanti.
 */
export function RevealCard({ reveal, lang }: { readonly reveal: Reveal; readonly lang: Lang }) {
  const rarity = rarityOf(reveal.hero);
  return (
    <div
      className={`reveal-card rarity-${rarity} is-${reveal.kind}`}
      data-testid="reveal-card"
      data-kind={reveal.kind}
    >
      <HeroPlate hero={reveal.hero} lang={lang} />
      <strong>{heroName(lang, reveal.hero)}</strong>
      <span className="reveal-facts">
        {revealFacts(lang, reveal).map((fact) => (
          <FactView key={fact.label} fact={fact} />
        ))}
      </span>
    </div>
  );
}
