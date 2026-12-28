import type { BoostChoice } from "@o27/core";
import type { Order } from "@o27/data";
import { useRef } from "react";
import { isTooSoon } from "./doubleSend";

export function useBoostTap(
  onOrder: (order: Order, at: number) => void,
): (choice: BoostChoice, at: number) => void {
  const finished = useRef<number | null>(null);
  return ({ goal, order }, at) => {
    const again = isTooSoon(finished.current, at);
    finished.current = again || goal === "finish" ? at : null;
    if (!again) onOrder(order, at);
  };
}
