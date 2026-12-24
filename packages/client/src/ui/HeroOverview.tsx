import type { OrderResult, PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import type { HeroId, Order } from "@o27/data";
import { levelFact } from "../game/heroFacts";
import { heroName } from "../game/heroView";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { HeroPlate, HeroStars } from "./HeroPlate";
import { HeroSheetBody } from "./HeroSheetBody";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly hero: HeroId;
  readonly send: (order: Order) => OrderResult;
  readonly onDevour: () => void;
  readonly onChests: () => void;
}

export function HeroOverview(props: Props) {
  const { state, lang, hero } = props;
  const owned = state.heroes.owned[hero];
  return (
    <>
      <HeroPlate hero={hero} lang={lang} size="big" unknown={owned === undefined} />
      <div className="hero-title">
        <strong>{heroName(lang, hero)}</strong>
        {owned !== undefined && (
          <>
            <FactView fact={levelFact(lang, owned.level, HEROES.maxLevel)} />
            <HeroStars stars={owned.stars} lang={lang} />
          </>
        )}
      </div>
      <HeroSheetBody
        state={state}
        lang={lang}
        hero={hero}
        send={props.send}
        onDevour={props.onDevour}
        onChests={props.onChests}
      />
    </>
  );
}
