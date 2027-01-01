import type { PlayerState } from "@o27/core";
import { leadMove } from "@o27/core/marches-page";
import type { LeadMove } from "@o27/core/marches-page";
import type { Gesture, HeroId, HeroSlot, Order } from "@o27/data";
import { useState } from "react";
import type { ReactNode } from "react";
import { noteGesture } from "../game/gestures";
import { keepKeyboard } from "../game/keyboardRoom";
import { leadMoveText } from "../game/marchFacts";
import { marchText } from "../game/marchText";
import type { Lang } from "../game/text";
import { isOrderOpen } from "../game/unlock";
import "./HeroSwap.css";

export function HeroSwap(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly slot: HeroSlot;
  readonly gesture: Gesture;
  readonly onOrder: (order: Order) => boolean;
  readonly children: (ask: (order: Order) => boolean) => ReactNode;
}) {
  const { state, lang, slot, onOrder } = props;
  const [asked, setAsked] = useState<HeroId | null>(null);
  const moveOf = (hero: HeroId | null): LeadMove | null =>
    hero === null || !isOrderOpen("setMarch", state.tier) ? null : leadMove(state, hero, slot);
  const move = moveOf(asked);
  const ask = (order: Order): boolean => {
    const hero = order.type === "assignHero" ? order.hero : null;
    const held = moveOf(hero) !== null;
    setAsked(held ? hero : null);
    return !held && onOrder(order);
  };
  return (
    <>
      {props.children(ask)}
      {asked !== null && move !== null && (
        <div className="hero-swap" role="status" data-testid="hero-swap">
          <p>{leadMoveText(lang, asked, move)}</p>
          <button
            type="button"
            className="button button-small button-quiet"
            data-testid="hero-swap-go"
            onMouseDown={keepKeyboard}
            onClick={() => {
              setAsked(null);
              if (onOrder({ type: "assignHero", slot, hero: asked })) noteGesture(props.gesture);
            }}
          >
            {marchText(lang, "march.takeIt")}
          </button>
        </div>
      )}
    </>
  );
}
