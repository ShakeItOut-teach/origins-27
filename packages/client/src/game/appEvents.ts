import type { Dispatch, SetStateAction } from "react";
import type { GameEvent } from "@o27/core";
import type { Moments } from "../ui/MomentNotes";
import { doneNoteOf } from "./doneNote";
import { guideDesk } from "./guideDesk";
import { withHunt } from "./huntNotes";
import type { HuntNote } from "./huntNotes";
import { withLoss } from "./lossNotes";
import type { Loss } from "./lossNotes";

type Setter<T> = Dispatch<SetStateAction<T>>;

export interface AppNotes {
  readonly losses: Setter<readonly Loss[]>;
  readonly hunts: Setter<readonly HuntNote[]>;
  readonly landed: Setter<number | null>;
  readonly enlisted: Setter<Moments["enlisted"]>;
  readonly hitAt: Setter<number>;
  readonly beast: Setter<Moments["beastNote"]>;
  readonly done: Setter<Moments["doneNote"]>;
  readonly starved: Setter<number>;
}

const UNHURT = { repelled: true, sugar: 0, bricks: 0, proteins: 0, troopsLost: 0 } as const;

function noteBeast(event: GameEvent, set: AppNotes): void {
  if (event.type === "leviathanRepelled") set.beast(UNHURT);
  if (event.type !== "leviathanStruck") return;
  const { sugar, bricks, proteins, troopsLost } = event;
  set.beast({ repelled: false, sugar, bricks, proteins, troopsLost });
}

export function noteEvents(events: readonly GameEvent[], set: AppNotes): void {
  const isGuided = guideDesk().get().on;
  for (const event of events) {
    if (!isGuided) {
      set.losses((notes) => withLoss(notes, event));
      set.hunts((notes) => withHunt(notes, event));
    }
    set.done((note) => doneNoteOf(event) ?? note);
    noteBeast(event, set);
    if (event.type === "apexReached") set.landed(event.place);
    if (event.type === "allianceJoined") set.enlisted({ banner: event.banner, auto: event.auto });
    if (event.type === "attackSuffered" || event.type === "leviathanStruck") set.hitAt(event.at);
    if (event.type === "troopsStarved") set.starved((count) => count + event.count);
  }
}
