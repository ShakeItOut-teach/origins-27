import type { EssenceGain } from "@o27/core";
import { essencePaid, essenceTitle, essencesLeft } from "../game/essenceReport";
import type { Lang } from "../game/text";
import { EssenceLines } from "./EssenceLines";
import { FactView } from "./FactView";
import { HeroMedal } from "./HeroPlate";
import "./EssenceGains.css";

export function EssenceGains({ lang, gain }: { readonly lang: Lang; readonly gain: EssenceGain }) {
  const { hero } = gain;
  if (hero === null)
    return (
      <section className="essence-gains" data-testid="essence-waits">
        <h3>{essenceTitle(lang, gain)}</h3>
        <EssenceLines {...{ lang, gain }} />
      </section>
    );
  const left = essencesLeft(lang, gain);
  return (
    <section className="essence-gains" data-testid="essence-gains">
      {essencePaid(lang, gain).map((fact) => (
        <div key={hero} className="essence-gains-hero">
          <HeroMedal hero={hero} />
          <FactView fact={fact} testId="essence-paid" />
        </div>
      ))}
      {left !== null && <p data-testid="essence-left">{left}</p>}
    </section>
  );
}
