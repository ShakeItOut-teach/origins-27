import type { Reveal } from "./heroReveal";

export interface OpeningShown {
  readonly reveals: readonly Reveal[];
  readonly index: number;
  readonly over: boolean;
}

let shown: OpeningShown | null = null;

export const showOpening = (next: OpeningShown | null): void => {
  shown = next;
};

export const openingShown = (): OpeningShown | null => shown;
