import { partySize } from "@o27/core";
import type { Party, PlayerState } from "@o27/core";
import type { TroopId } from "@o27/data";
import { useState } from "react";
import { noteGesture } from "./gestures";
import {
  choiceGesture,
  markOf,
  openingChoice,
  partyFor,
  shortcutParty,
  undone,
} from "./partyChoice";
import type { Choice, ChosenBy, Shortcut } from "./partyChoice";
import { afterSend, readPartyMemory, savePartyMemory } from "./partyMemory";
import type { PartyTarget } from "./partyMemory";
import { deviceShelf } from "./shelf";
import { justEnough } from "./targetForecast";
import type { Fight } from "./targetForecast";

export interface PartyPick {
  readonly party: Party;
  readonly count: number;
  readonly best: Party | null;
  readonly mark: Shortcut | null;
  readonly choose: (by: Shortcut) => void;
  readonly take: (party: Party) => void;
  readonly set: (troop: TroopId, count: number, by: ChosenBy | "undone") => void;
  readonly sent: (accepted: boolean) => boolean;
}

interface Against {
  readonly memory?: PartyTarget;
  readonly fight?: Fight;
  readonly start?: Party;
}

export function useParty(
  state: Pick<PlayerState, "troops">,
  { memory, fight, start }: Against = {},
): PartyPick {
  const { troops } = state;
  const best = fight === undefined ? null : justEnough(fight, troops);
  const [opened] = useState(() => {
    if (start !== undefined) return { by: "last", party: start, recalled: false } as const;
    const last = memory === undefined ? null : readPartyMemory(deviceShelf(), memory);
    return openingChoice(troops, last, best);
  });
  const [choice, setChoice] = useState<Choice>(opened);
  const [kept, setKept] = useState<Choice>(opened);
  const party = partyFor(choice, troops);
  return {
    party,
    count: partySize(party),
    best,
    mark: markOf(choice, troops, best),
    choose: (by) => {
      const next = shortcutParty(by, troops, best);
      setChoice(next);
      setKept(next);
    },
    take: (group) => {
      const next = { by: "last", party: group } as const;
      setChoice(next);
      setKept(next);
    },
    set: (troop, count, by) => {
      const next = { ...party, [troop]: count };
      if (by === "undone") {
        setChoice(undone(kept, next, troops));
        return;
      }
      setChoice({ by, party: next });
      if (by !== "slid") setKept({ by, party: next });
    },
    sent: (accepted) => {
      const untouched = choice === opened;
      const after = afterSend(accepted, memory, untouched && opened.recalled);
      if (after.keep !== null) savePartyMemory(deviceShelf(), after.keep, party);
      if (after.counted) noteGesture("troopKept");
      const gesture = accepted && !untouched ? choiceGesture(choice.by) : null;
      if (gesture !== null) noteGesture(gesture);
      return accepted;
    },
  };
}
