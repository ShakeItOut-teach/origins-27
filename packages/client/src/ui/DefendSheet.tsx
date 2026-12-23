import { escortTrip, partySize } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { TextKey, TroopId } from "@o27/data";
import { escortBlocked } from "../game/blocked";
import type { FeedAttack } from "../game/community";
import { fillText as fill, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { GlyphClose } from "./GlyphClose";
import { PartyRows, useParty } from "./PartyPicker";

export function DefendSheet({
  state,
  lang,
  attack,
  onClose,
  onSend,
}: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly attack: FeedAttack;
  readonly onClose: () => void;
  readonly onSend: (party: Record<TroopId, number>) => void;
}) {
  const t = (key: TextKey): string => translate(lang, key);
  const pick = useParty(state);
  const { party } = pick;
  const trip = escortTrip(state, attack.defenderSlot);
  const blocked = escortBlocked(state, { trip, resolveAt: attack.resolveAt }, lang);

  return (
    <div className="veil veil-bottom" onClick={onClose}>
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        data-testid="defend-sheet"
        onClick={(event) => {
          event.stopPropagation();
        }}
      >
        <div className="sheet-head sheet-head-plain">
          <div>
            <h2>{fill(t("feed.defendTitle"), { name: attack.defenderName })}</h2>
          </div>
          <GlyphClose label={t("action.close")} onClose={onClose} />
        </div>
        <p className="sheet-role">{t("feed.defendHint")}</p>
        {trip !== null && (
          <p className="sheet-building" data-testid="defend-trip">
            {fill(t("feed.trip"), {
              t: formatDuration(trip, lang),
              c: formatDuration(Math.max(0, attack.resolveAt - state.now), lang),
            })}
          </p>
        )}
        {blocked === null ? (
          <PartyRows {...pick} state={state} lang={lang} />
        ) : (
          <p className="sheet-building is-warning" data-testid="defend-blocked">
            {blocked}
          </p>
        )}
        <button
          type="button"
          className="button"
          disabled={blocked !== null || partySize(party) === 0}
          data-testid="defend-send"
          onClick={() => {
            onSend(party);
          }}
        >
          {t("feed.send")}
        </button>
      </div>
    </div>
  );
}
