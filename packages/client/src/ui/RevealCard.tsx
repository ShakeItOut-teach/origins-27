import { heroGainFact } from "../game/revealFacts";
import type { Reveal } from "../game/heroReveal";
import { heroName, rarityOf } from "../game/heroView";
import { isUnlocked } from "../game/revealKind";
import { revealWord } from "../game/revealWords";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { HeroPlate, HeroStars } from "./HeroPlate";

export function RevealCard({ reveal, lang }: { readonly reveal: Reveal; readonly lang: Lang }) {
  const unlocked = isUnlocked(reveal);
  const gain = heroGainFact(lang, reveal).at(-1);
  return (
    <div
      className={`reveal-card rarity-${rarityOf(reveal.hero)}${unlocked ? " is-unlocked" : ""}`}
      data-testid="reveal-card"
      data-kind={reveal.kind}
    >
      <div className="reveal-card-front">
        <HeroPlate hero={reveal.hero} lang={lang} size="big" />
        <strong>{heroName(lang, reveal.hero)}</strong>
        <span className="reveal-word" data-testid="reveal-word">
          {revealWord(lang, reveal)}
        </span>
        {!unlocked && (
          <span className="reveal-gain">
            {reveal.amber > 0 && gain !== undefined ? (
              <FactView fact={gain} />
            ) : (
              <HeroStars stars={reveal.stars} lang={lang} />
            )}
          </span>
        )}
      </div>
      <div className="reveal-card-back" aria-hidden="true" />
    </div>
  );
}
