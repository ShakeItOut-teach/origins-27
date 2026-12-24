import type { CSSProperties } from "react";
import { essencePlaces } from "../game/essencePlaces";
import { cellsFact } from "../game/heroPurse";
import { heroGainFact, toFindFact } from "../game/revealFacts";
import type { Reveal } from "../game/heroReveal";
import { heroImage, heroName, rarityName, rarityOf } from "../game/heroView";
import { lagOf } from "../game/revealTiming";
import { revealWord } from "../game/revealWords";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { PlanktonMark } from "./PlanktonMark";

export function EssenceReveal({ reveal, lang }: { readonly reveal: Reveal; readonly lang: Lang }) {
  const rarity = rarityOf(reveal.hero);
  const [gain] = heroGainFact(lang, reveal);
  const share = (n: number): string => String(Math.min(1, n / Math.max(1, reveal.need)));
  return (
    <div
      className={`essence-reveal rarity-${rarity}`}
      data-testid="essence-reveal"
      data-kind={reveal.kind}
      data-known={reveal.known}
    >
      <div className={`essence-drop${reveal.known ? " is-known" : " is-unknown"}`}>
        <PlanktonMark figure="drop" rarity={rarity} side={480} />
        <div className="hero-paper">
          <img src={heroImage(reveal.hero)} alt="" />
        </div>
        <span className="essence-cover" />
        {essencePlaces(reveal.cells).map(({ x, y }, index) => (
          <span
            key={index}
            className="essence"
            data-testid="essence"
            style={
              { "--essence-x": x, "--essence-y": y, "--essence-lag": lagOf(index) } as CSSProperties
            }
          >
            <PlanktonMark figure="essence" rarity={rarity} />
          </span>
        ))}
      </div>
      <span className="essence-word" data-testid="reveal-word">
        {revealWord(lang, reveal)}
        {gain !== undefined && <FactView fact={gain} />}
      </span>
      <span className="essence-hero">
        {!reveal.known && <FactView fact={toFindFact(lang)} />}
        <strong>{heroName(lang, reveal.hero)}</strong>
        <span className="essence-rarity">{rarityName(lang, rarity)}</span>
      </span>
      {reveal.full && <span data-testid="essence-full">{translate(lang, "hero.starsMax")}</span>}
      {reveal.gauged && (
        <>
          <span
            className="essence-gauge"
            style={
              {
                "--essence-before": share(reveal.gathered - reveal.cells),
                "--essence-after": share(reveal.gathered),
              } as CSSProperties
            }
          />
          <FactView fact={cellsFact(lang, reveal.gathered, reveal.need)} />
        </>
      )}
    </div>
  );
}
