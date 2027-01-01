import type { TutorialId } from "@o27/data";
import { still } from "./tutorialRun";
import type { Move, TutorialSession } from "./tutorialRun";

export const OFF_LOOKS = 8;
export const ASIDE_MS = 5 * 60_000;

export type Asides = Map<TutorialId, number>;

export const isOff = (element: Element): boolean =>
  "disabled" in element && element.disabled === true;

export function isAside(asides: Asides, id: TutorialId, now: number): boolean {
  const since = asides.get(id);
  return since !== undefined && now >= since && now - since < ASIDE_MS;
}

export function setAside(session: TutorialSession, asides: Asides, now: number): Move {
  if (session.running === null) return still(session);
  asides.set(session.running.id, now);
  return { session: { ...session, running: null, since: now }, gestures: [], save: false };
}
