import { shownPortrait } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { portraitGestures } from "@o27/data";

export function portraitMeasure(
  before: PlayerState,
  after: PlayerState,
): Readonly<Record<string, number>> {
  const shown = portraitGestures(shownPortrait(before));
  const chosen = portraitGestures(shownPortrait(after));
  return Object.fromEntries(
    chosen.filter((name) => !shown.includes(name)).map((name) => [name, 1]),
  );
}
