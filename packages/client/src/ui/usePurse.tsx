import type { OrderResult, PlayerState } from "@o27/core";
import type { HeroId, Order } from "@o27/data";
import { useState } from "react";
import type { ReactNode } from "react";
import { requestChests } from "../game/chestsFocus";
import { noteGesture } from "../game/gestures";
import { purseShown } from "../game/starPurse";
import type { Place, Rubric, Tab } from "../game/tabs";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { HeroPurse, HeroPurseSheets } from "./OnDemandViews";

export interface PurseWays {
  readonly place: Place;
  readonly send: (order: Order) => OrderResult;
  readonly onGo: (tab: Tab, rubric: Rubric | null) => void;
}

export function usePurse(
  state: PlayerState,
  lang: Lang,
  ways: PurseWays,
): { readonly tongue: ReactNode; readonly sheets: ReactNode } {
  const [open, setOpen] = useState<HeroId | "list" | null>(null);
  if (open !== null && !isVisible("heroGrowth", state.tier)) setOpen(null);
  return {
    tongue: purseShown(state) && (
      <HeroPurse
        {...{ state, lang }}
        onOpen={() => {
          noteGesture("heroPurse");
          setOpen("list");
        }}
      />
    ),
    sheets: open !== null && (
      <HeroPurseSheets
        {...{ state, lang, open }}
        send={ways.send}
        onOpen={setOpen}
        onChests={() => {
          setOpen(null);
          requestChests();
          ways.onGo("cell", "chests");
        }}
      />
    ),
  };
}
