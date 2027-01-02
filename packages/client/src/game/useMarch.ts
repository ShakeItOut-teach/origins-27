import { withLead, withoutGuards } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { marchViews } from "@o27/core/marches-page";
import type { MarchView } from "@o27/core/marches-page";
import type { HeroId } from "@o27/data";
import { useState } from "react";

export interface MarchPick {
  readonly views: readonly MarchView[];
  readonly index: number | null;
  readonly view: MarchView | null;
  readonly lead: HeroId | null;
  readonly led: PlayerState;
  readonly choose: (march: number) => void;
  readonly leave: () => void;
}

export const marchOf = ({ index }: MarchPick): { readonly march?: number } =>
  index === null ? {} : { march: index };

export function useMarch(state: PlayerState): MarchPick {
  const [chosen, setChosen] = useState<number | null>(null);
  const views = marchViews(state);
  const found = chosen === null ? undefined : views[chosen];
  const view = found === undefined || found.status === "out" ? null : found;
  const home = withoutGuards(state);
  return {
    views,
    view,
    index: view?.march ?? null,
    lead: view?.lead ?? null,
    led: view === null ? home : withLead(home, view.lead),
    choose: setChosen,
    leave: () => {
      setChosen(null);
    },
  };
}
