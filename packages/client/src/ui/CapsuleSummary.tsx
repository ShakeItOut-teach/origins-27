import { heroStanding, summaryFacts } from "../game/heroFacts";
import { cellsFact } from "../game/heroPurse";
import { summaryOf } from "../game/heroReveal";
import type { Reveal, SummaryHero } from "../game/heroReveal";
import { heroName, rarityName, rarityOf } from "../game/heroView";
import { gainedCells } from "../game/revealFacts";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ChestSummary } from "./ChestSummary";
import { FactView } from "./FactView";
import { HeroBar } from "./HeroGauge";
import { HeroMedal } from "./HeroPlate";
import "./CapsuleSummary.css";

function SummaryLine({ one, lang }: { readonly one: SummaryHero; readonly lang: Lang }) {
  const { hero, state, gathered, need } = one;
  const unknown = state === "toFind";
  const name = heroName(lang, hero);
  const rarity = rarityOf(hero);
  const standing = heroStanding(lang, one);
  return (
    <li className={`is-${state} rarity-${rarity}`}>
      <HeroMedal hero={hero} unknown={unknown} />
      <span className="capsule-summary-way">
        <span className="capsule-summary-name">
          <span aria-hidden={unknown || undefined}>{name}</span>
          {unknown && (
            <span className="voice-only">
              {fillText(translate(lang, "hero.cardToFind"), { name })}
            </span>
          )}
          <span className="capsule-summary-rarity">{rarityName(lang, rarity)}</span>
        </span>
        {standing !== null && <span className="capsule-summary-standing">{standing}</span>}
        {one.gauged && (
          <HeroBar label={cellsFact(lang, gathered, need).label} now={gathered} max={need} />
        )}
      </span>
      {one.cells > 0 && <FactView fact={gainedCells(lang, one)} />}
    </li>
  );
}

export function CapsuleSummary(props: {
  readonly reveals: readonly Reveal[];
  readonly lang: Lang;
  readonly onContinue: () => void;
}) {
  const { reveals, lang } = props;
  const summary = summaryOf(reveals);
  return (
    <ChestSummary
      lang={lang}
      testId="capsule-summary"
      gains={summaryFacts(lang, summary).map((fact) => ({ fact }))}
      onContinue={props.onContinue}
    >
      <ul className="capsule-summary-list">
        {summary.heroes.map((one) => (
          <SummaryLine key={one.hero} one={one} lang={lang} />
        ))}
      </ul>
    </ChestSummary>
  );
}
