import { partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { useState } from "react";
import { noteGesture } from "../game/gestures";
import { afterSend, keptFor, readPartyMemory, savePartyMemory } from "../game/partyMemory";
import { deviceShelf } from "../game/shelf";
import type { PartyTarget } from "../game/partyMemory";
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
  /** Le groupe proposé est celui de la dernière fois, et le joueur n'y a pas touché (QV-07). */
  readonly remembered: boolean;
  /** À appeler avec la réponse de l'envoi : parti, le groupe est retenu pour la prochaine fois. */
  readonly sent: (accepted: boolean) => boolean;
}

/**
 * Le groupe à envoyer : par défaut tout le monde part, le joueur peut en garder à la maison.
 * Contre une sorte de cible (`memory`), le dernier groupe parti est proposé de nouveau (QV-07).
 */
export function useParty(state: PlayerState, memory?: PartyTarget): PartyPick {
  const [start] = useState(() =>
    memory === undefined ? null : keptFor(state.troops, readPartyMemory(deviceShelf(), memory)),
  );
  const [kept, setKeptNow] = useState<Party>(() => start ?? partyOf());
  const [touched, setTouched] = useState(false);
  const party = partyOf();
  for (const id of TROOP_IDS) party[id] = Math.max(0, state.troops[id] - kept[id]);
  const remembered = start !== null && !touched;
  const setKept = (next: Party): void => {
    setKeptNow(next);
    setTouched(true);
  };
  const sent = (accepted: boolean): boolean => {
    const after = afterSend(accepted, memory, remembered);
    if (after.keep !== null) savePartyMemory(deviceShelf(), after.keep, party);
    if (after.counted) noteGesture("troopKept");
    return accepted;
  };
  return { kept, setKept, party, remembered, sent };
}

interface Props extends PartyPick {
  readonly state: PlayerState;
  readonly lang: Lang;
}

/** Une ligne par sorte de cellule fille présente : moins, le nombre qui part, plus. */
export function PartyRows({ state, lang, kept, setKept, party, remembered }: Props) {
  const name = (id: TroopId): string => translate(lang, `troop.${id}.name`);
  return (
    <div className="party" aria-label={translate(lang, "label.party")}>
      {remembered && (
        <p className="sheet-role" data-testid="party-remembered">
          {translate(lang, "party.remembered")}
        </p>
      )}
      {TROOP_IDS.filter((id) => state.troops[id] > 0).map((id) => (
        <div key={id} className="party-row">
          <TroopIcon id={id} size={24} />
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
