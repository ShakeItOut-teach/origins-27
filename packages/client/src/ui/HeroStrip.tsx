import type { PlayerState } from "@o27/core";
import type { Gesture, HeroId, HeroSlot, Order } from "@o27/data";
import { useEffect, useRef } from "react";
import { noteGesture } from "../game/gestures";
import { stripHeroes } from "../game/heroStrip";
import type { StripHero } from "../game/heroStrip";
import { keepKeyboard } from "../game/keyboardRoom";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { HeroMedal } from "./HeroPlate";
import { LineIcon } from "./LineIcon";
import "./HeroStrip.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly slot: HeroSlot;
  readonly gesture: Gesture;
  readonly onOrder: (order: Order) => boolean;
  readonly lead?: HeroId | null | undefined;
  readonly onLead?: ((hero: HeroId | null) => void) | undefined;
  readonly planned?: boolean;
}

function StripButton(props: {
  readonly one: StripHero;
  readonly slot: HeroSlot;
  readonly planned: boolean;
  readonly onPick: () => void;
}) {
  const { one, slot } = props;
  return (
    <button
      type="button"
      className="glyph-button hero-strip-one"
      aria-pressed={one.here}
      aria-label={one.label}
      disabled={one.away && !props.planned}
      data-testid={`strip-${slot}-${one.hero}`}
      onMouseDown={keepKeyboard}
      onClick={props.onPick}
    >
      <span className="hero-strip-medal">
        <HeroMedal hero={one.hero} />
        {one.badge !== null && (
          <span className="hero-strip-badge" data-testid={`strip-badge-${one.badge}`}>
            <LineIcon name={one.badge} />
          </span>
        )}
      </span>
      <span className="hero-strip-value">
        {one.moves && <LineIcon name="route" size={20} />}
        {one.value}
      </span>
    </button>
  );
}

export function HeroStrip(props: Props) {
  const { state, lang, slot, gesture, onOrder, lead, onLead } = props;
  const strip = useRef<HTMLDivElement>(null);
  const heroes = stripHeroes(lang, state, slot, lead);
  const chosen = heroes.find((one) => one.here)?.hero;
  useEffect(() => {
    const row = strip.current;
    const here = row?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? null;
    if (row === null || here === null) return;
    const end = here.offsetLeft + here.offsetWidth - row.clientWidth;
    row.scrollLeft = Math.min(Math.max(row.scrollLeft, end), here.offsetLeft);
  }, [chosen]);
  const pick = ({ hero, here }: StripHero): void => {
    if (onLead !== undefined) onLead(here ? null : hero);
    else if (!here && onOrder({ type: "assignHero", slot, hero })) noteGesture(gesture);
    else if (here && slot === "defense") onOrder({ type: "assignHero", slot, hero: null });
  };
  return (
    <div
      className="hero-strip"
      ref={strip}
      role="group"
      aria-label={translate(lang, slot === "offense" ? "hero.placeOffense" : "hero.placeDefense")}
      data-testid={`strip-${slot}`}
    >
      {heroes.map((one) => (
        <StripButton
          key={one.hero}
          one={one}
          slot={slot}
          planned={props.planned === true}
          onPick={() => {
            pick(one);
          }}
        />
      ))}
    </div>
  );
}
