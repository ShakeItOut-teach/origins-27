import type { OrderResult, PlayerState } from "@o27/core";
import type { HeroId, Order } from "@o27/data";
import { useEffect, useRef, useState } from "react";
import { levelFact } from "../game/heroFacts";
import { heroName, starsLabel } from "../game/heroView";
import { servingImage } from "../game/marchFacts";
import { reducedMotion } from "../game/motion";
import type { Lang } from "../game/text";
import { tokenMs } from "../game/tokens";
import { isVisible } from "../game/unlock";
import { FactView } from "./FactView";
import { HatchParty } from "./HatchParty";
import { HeroExperience } from "./HeroExperience";
import { HeroFollow } from "./HeroFollow";
import { HeroPlate, HeroStars } from "./HeroPlate";
import { HeroSheetBody } from "./HeroSheetBody";
import { HeroStarUp } from "./HeroStarUp";
import { HeroTable } from "./HeroTable";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly hero: HeroId;
  readonly send: (order: Order) => OrderResult;
  readonly fed: boolean;
  readonly ready: () => boolean;
  readonly onSaid: (said: string) => void;
  readonly onDevour: () => void;
  readonly onChests: () => void;
}

export function HeroOverview(props: Props) {
  const { state, lang, hero } = props;
  const owned = state.heroes.owned[hero];
  const grows = owned !== undefined && isVisible("heroGrowth", state.tier);
  const portrait = useRef<HTMLDivElement>(null);
  const spring = useRef<HTMLSpanElement>(null);
  const [won, setWon] = useState({ n: 0, party: false });
  useEffect(() => {
    if (!won.party) return undefined;
    const end = setTimeout(() => {
      setWon(({ n }) => ({ n, party: false }));
    }, tokenMs("--dur-party-again"));
    return () => {
      clearTimeout(end);
    };
  }, [won]);
  const onStar = (): void => {
    portrait.current?.scrollIntoView({ block: "nearest" });
    setWon(({ n }) => ({ n: n + 1, party: !reducedMotion() }));
    props.onSaid(starsLabel(lang, (owned?.stars ?? 0) + 1));
  };
  const follow = <HeroFollow {...{ state, lang, hero }} send={props.send} onSaid={props.onSaid} />;
  return (
    <>
      <div ref={portrait} className={`hero-portrait${grows ? " is-growing" : ""}`}>
        {won.party && (
          <HatchParty
            key={won.n}
            level="star"
            hero={hero}
            calm={false}
            card={portrait}
            mouth={spring}
          />
        )}
        <span ref={spring} className="hero-spring" aria-hidden />
        <HeroPlate
          hero={hero}
          lang={lang}
          size="big"
          unknown={owned === undefined}
          moving={servingImage(lang, state, hero)}
          stage="sheet"
        />
      </div>
      <div className="hero-title">
        <strong>{heroName(lang, hero)}</strong>
        {grows && <HeroStars stars={owned.stars} lang={lang} fresh={won.n > 0} />}
        {owned !== undefined && !grows && <FactView fact={levelFact(lang, owned.level)} />}
      </div>
      {grows && <HeroExperience lang={lang} tier={state.tier} owned={owned} fed={props.fed} />}
      {grows && (
        <HeroStarUp
          state={state}
          lang={lang}
          hero={hero}
          send={props.send}
          ready={props.ready}
          onStar={onStar}
          onChests={props.onChests}
        >
          {follow}
        </HeroStarUp>
      )}
      <HeroSheetBody
        state={state}
        lang={lang}
        hero={hero}
        send={props.send}
        follow={follow}
        onChests={props.onChests}
      />
      {grows && (
        <HeroTable
          state={state}
          lang={lang}
          hero={hero}
          onDevour={props.onDevour}
          onChests={props.onChests}
        />
      )}
    </>
  );
}
