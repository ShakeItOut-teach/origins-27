import { partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { useState } from "react";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { TroopIcon } from "./icons";

type Party = Record<TroopId, number>;

export interface PartyPick {
  /** Les cellules gardées à la maison, sorte par sorte. */
  readonly kept: Party;
  readonly setKept: (kept: Party) => void;
  /** Le groupe qui part : tout le monde, moins ce qui est gardé. */
  readonly party: Party;
}

/** Le groupe à envoyer : par défaut tout le monde part, le joueur peut en garder à la maison. */
export function useParty(state: PlayerState): PartyPick {
  const [kept, setKept] = useState<Party>(() => partyOf());
  const party = partyOf();
  for (const id of TROOP_IDS) party[id] = Math.max(0, state.troops[id] - kept[id]);
  return { kept, setKept, party };
}

interface Props extends PartyPick {
  readonly state: PlayerState;
  readonly lang: Lang;
}

/** Une ligne par sorte de cellule fille présente : moins, le nombre qui part, plus. */
export function PartyRows({ state, lang, kept, setKept, party }: Props) {
  const name = (id: TroopId): string => translate(lang, `troop.${id}.name`);
  return (
    <div className="party" aria-label={translate(lang, "label.party")}>
      {TROOP_IDS.filter((id) => state.troops[id] > 0).map((id) => (
        <div key={id} className="party-row">
          <TroopIcon id={id} />
          <span className="party-name">{name(id)}</span>
          <button
            type="button"
            className="step"
            aria-label={`${name(id)} −`}
            disabled={party[id] === 0}
            onClick={() => {
              setKept({ ...kept, [id]: kept[id] + 1 });
            }}
          >
            −
          </button>
          <span className="party-count" data-testid={`party-${id}`}>
            {party[id]}
          </span>
          <button
            type="button"
            className="step"
            aria-label={`${name(id)} +`}
            disabled={kept[id] === 0}
            onClick={() => {
              setKept({ ...kept, [id]: Math.max(0, kept[id] - 1) });
            }}
          >
            +
          </button>
        </div>
      ))}
    </div>
  );
}
