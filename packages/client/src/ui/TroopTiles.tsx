import type { PlayerState } from "@o27/core";
import { aliveParty } from "@o27/core";
import type { TroopId } from "@o27/data";
import { growingOf } from "../game/army";
import type { Alive } from "../game/livingTroops";
import type { Lang } from "../game/text";
import { TroopTile } from "./TroopTile";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly troops: readonly TroopId[];
  readonly picked: TroopId | null;
  readonly living: ReadonlyMap<TroopId, Alive>;
  readonly onPick: (troop: TroopId) => void;
  readonly id?: string;
}

export function TroopTiles({ state, lang, troops, picked, living, onPick, id }: Props) {
  const owned = aliveParty(state);
  const growing = growingOf(state);
  return (
    <ul className="troop-tiles" id={id} data-testid={id ?? "troop-tiles"}>
      {troops.map((troop) => (
        <TroopTile
          key={troop}
          {...{ lang, troop }}
          owned={owned[troop]}
          growing={growing.get(troop) ?? 0}
          picked={troop === picked}
          alive={troop === picked ? "still" : (living.get(troop) ?? "still")}
          onPick={() => {
            onPick(troop);
          }}
        />
      ))}
    </ul>
  );
}
