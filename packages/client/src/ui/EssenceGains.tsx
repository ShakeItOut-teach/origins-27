import type { EssenceGain } from "@o27/core";
import { essenceTitle } from "../game/essenceReport";
import type { Lang } from "../game/text";
import { EssenceLines } from "./EssenceLines";
import { HeroMedal } from "./HeroPlate";
import "./EssenceGains.css";

export function EssenceGains({ lang, gain }: { readonly lang: Lang; readonly gain: EssenceGain }) {
  return (
    <section
      className="essence-gains"
      data-testid={gain.hero === null ? "essence-waits" : "essence-gains"}
    >
      <h3>
        {gain.hero !== null && <HeroMedal hero={gain.hero} />}
        {essenceTitle(lang, gain)}
      </h3>
      <EssenceLines {...{ lang, gain }} />
    </section>
  );
}
