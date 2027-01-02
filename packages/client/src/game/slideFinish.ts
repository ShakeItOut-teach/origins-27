import { boostChoices } from "@o27/core";
import type { BoostChoice, PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { useContext, useEffect, useEffectEvent, useRef } from "react";
import { useBoostTap } from "./boostTap";
import { noteGesture } from "./gestures";
import { OrderRefusals } from "./orderRefusals";

export const finishChoice = (state: PlayerState): BoostChoice | null =>
  boostChoices(state, "construction").find(({ goal }) => goal === "finish") ?? null;

export function useSlideFinish(
  onOrder: (order: Order) => boolean,
  onRefused: () => void,
): (choice: BoostChoice, at: number) => void {
  const listen = useContext(OrderRefusals);
  const isWaiting = useRef(false);
  const refused = useEffectEvent(onRefused);
  useEffect(
    () =>
      listen("useBoost", ({ target }) => {
        if (target !== "construction" || !isWaiting.current) return false;
        isWaiting.current = false;
        refused();
        return false;
      }),
    [listen],
  );
  return useBoostTap((order) => {
    isWaiting.current = onOrder(order);
    if (isWaiting.current) noteGesture("slideFinish");
  });
}
