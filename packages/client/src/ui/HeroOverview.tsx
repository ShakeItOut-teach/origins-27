import type { OrderResult, PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import type { HeroId, Order } from "@o27/data";
import { useEffect, useRef, useState } from "react";
import { levelFact } from "../game/heroFacts";
import { heroName, starsLabel } from "../game/heroView";
import { reducedMotion } from "../game/motion";
import type { Lang } from "../game/text";
import { tokenMs } from "../game/tokens";
import { isVisible } from "../game/unlock";
import { FactView } from "./FactView";
import { HatchParty } from "./HatchParty";
import { HeroExperience } from "./HeroExperience";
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
  readonly onSaid: (said: string) => void;
  readonly onDevour: () => void;
  readonly onChests: () => void;
}

export function HeroOverview(props: Props) {
  const { state, lang, hero } = props;
  const owned = state.heroes.owned[hero];
  const grows = owned !== undefined && isVisible("heroGrowth", state.tier);
  const portrait = useRef<HTMLDivElement>(null);
  const stars = useRef<HTMLDivElement>(null);
  const [won, setWon] = useState<"no" | "party" | "yes">("no");
  const wonAt = useRef(Number.NEGATIVE_INFINITY);
  useEffect(() => {
    if (won !== "party") return undefined;
    const end = setTimeout(() => {
      setWon("yes");
    }, tokenMs("--dur-party-again"));
    return () => {
      clearTimeout(end);
    };
  }, [won]);
  const onStar = (): void => {
    wonAt.current = performance.now();
    portrait.current?.scrollIntoView({ block: "nearest" });
    setWon(reducedMotion() ? "yes" : "party");
    props.onSaid(starsLabel(lang, (owned?.stars ?? 0) + 1));
  };
  return (
    <>
      <div ref={portrait} className={`hero-portrait${grows ? " is-growing" : ""}`}>
        {won === "party" && (
          <HatchParty level="star" hero={hero} calm={false} card={portrait} mouth={stars} />
        )}
        <HeroPlate hero={hero} lang={lang} size="big" unknown={owned === undefined} />
      </div>
      <div className="hero-title">
        <strong>{heroName(lang, hero)}</strong>
        {owned !== undefined && (
          <div ref={stars}>
            <HeroStars stars={owned.stars} lang={lang} fresh={won !== "no"} />
          </div>
        )}
        {owned !== undefined && !grows && (
          <FactView fact={levelFact(lang, owned.level, HEROES.maxLevel)} />
        )}
      </div>
      {grows && <HeroExperience lang={lang} tier={state.tier} owned={owned} fed={props.fed} />}
      {grows && (
        <HeroStarUp
          state={state}
          lang={lang}
          hero={hero}
          send={props.send}
          ready={() => performance.now() - wonAt.current >= tokenMs("--dur-party-again")}
          onStar={onStar}
          onChests={props.onChests}
        />
      )}
      <HeroSheetBody
        state={state}
        lang={lang}
        hero={hero}
        send={props.send}
        onChests={props.onChests}
      />
      {grows && <HeroTable state={state} lang={lang} hero={hero} onDevour={props.onDevour} />}
    </>
  );
}
