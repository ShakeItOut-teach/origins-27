import type { TextKey } from "@o27/data";
import { useRef } from "react";
import type { CSSProperties, RefObject } from "react";
import { capsulesLeft, nextWord } from "../game/capsuleSteps";
import { partyLevel } from "../game/hatchParty";
import type { Reveal } from "../game/heroReveal";
import { capsuleImage, rarityOf } from "../game/heroView";
import { lootFacts } from "../game/revealFacts";
import { lootLagOf } from "../game/revealTiming";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import type { CapsuleRun } from "../game/useCapsuleRun";
import { EssenceReveal } from "./EssenceReveal";
import { FactView } from "./FactView";
import { HatchParty } from "./HatchParty";
import { RevealCard } from "./RevealCard";
import "./ChestGain.css";
import "./HeroActions.css";

export function CapsuleScene(props: {
  readonly run: CapsuleRun;
  readonly reveal: Reveal;
  readonly total: number;
  readonly lang: Lang;
  readonly egg: RefObject<HTMLButtonElement | null>;
  readonly leads?: boolean;
}) {
  const { run, reveal, total, lang, egg, leads = false } = props;
  const { steps, calm } = run;
  const t = (key: TextKey): string => translate(lang, key);
  const slot = useRef<HTMLDivElement>(null);
  const mouth = useRef<HTMLSpanElement>(null);
  const open = steps.moment === "open";
  const left = capsulesLeft(steps, total);
  const level = partyLevel(reveal, rarityOf(reveal.hero));
  const staged = level === null ? "has-essences" : `party-${level}`;
  const loot = lootFacts(lang, reveal);
  const chains = open && !steps.chain && left > 1;
  const quiet = (isQuiet: boolean): string => `button${isQuiet ? " button-quiet" : ""}`;
  return (
    <div
      className={`capsule-scene is-${steps.moment}${calm ? " is-calm" : ""}${open ? ` ${staged}` : ""}`}
      data-testid="capsule-scene"
      data-moment={steps.moment}
      data-calm={calm}
    >
      {open && level !== null && (
        <HatchParty level={level} hero={reveal.hero} calm={calm} card={slot} mouth={mouth} />
      )}
      <button
        type="button"
        className="capsule-anywhere"
        tabIndex={-1}
        aria-hidden="true"
        data-testid="capsule-anywhere"
        onClick={run.touch}
      />
      <div className="hatch">
        <span ref={mouth} className="capsule-mouth" aria-hidden="true" />
        <button
          ref={egg}
          type="button"
          className="capsule-egg"
          aria-label={t("hero.capsuleOpen")}
          data-testid="capsule-egg"
          data-capsule-go
          disabled={open}
          onClick={run.touch}
        >
          <span className="capsule-shell">
            <img src={capsuleImage(open)} alt="" />
          </span>
        </button>
        <div className="hatch-rise">
          <div ref={slot} className="hatch-slot">
            {open &&
              (reveal.kind === "cells" ? (
                <EssenceReveal reveal={reveal} lang={lang} />
              ) : (
                <RevealCard reveal={reveal} lang={lang} />
              ))}
          </div>
        </div>
        {open && (
          <span className="capsule-lip">
            <img src={capsuleImage(true)} alt="" />
          </span>
        )}
      </div>
      <ul className="hatch-loot" data-testid="hatch-loot">
        {open &&
          loot.map((fact, index) => (
            <li
              key={fact.label}
              className="chest-gain"
              style={
                {
                  "--loot-from": (loot.length - 1) / 2 - index,
                  "--loot-lag": lootLagOf(index),
                } as CSSProperties
              }
            >
              <FactView fact={fact} />
            </li>
          ))}
      </ul>
      <div className="hero-actions">
        {open && (
          <button
            type="button"
            className={quiet(leads && chains)}
            data-testid="capsule-next"
            data-capsule-go
            onClick={run.next}
          >
            {t(nextWord(left, total))}
          </button>
        )}
        {chains && (
          <button
            type="button"
            className={quiet(!leads)}
            data-testid="capsule-chain"
            onClick={run.chain}
          >
            {fillText(t("hero.chain"), { n: String(left) })}
          </button>
        )}
      </div>
    </div>
  );
}
