/**
 * Ce que la barre des onglets écoute en plus des touchers : la pastille « rien ne tourne » qui
 * s'allume ou s'éteint (QV-02), comptée comme geste (C-17). La décision est dans `game/tabs.ts`.
 */
import { useEffect, useRef } from "react";
import { noteGesture } from "../game/gestures";
import { idleCount, idleGesture } from "../game/tabs";
import type { Tab, Waiting } from "../game/tabs";

/** Compte la pastille « rien ne tourne » quand elle s'allume, et quand elle s'éteint. */
export function useIdleMeasure(waiting: Partial<Record<Tab, Waiting>>): void {
  const idle = idleCount(waiting);
  const before = useRef(0);
  useEffect(() => {
    const change = idleGesture(before.current, idle);
    before.current = idle;
    if (change !== null) noteGesture(change.gesture, change.count);
  }, [idle]);
}
