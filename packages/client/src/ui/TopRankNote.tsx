import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { APEX_RACE_PLACE, topRankNote } from "../game/landRank";
import { fillText } from "../game/researchTree";
import type { Place } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";

/**
 * Un organite au plus haut niveau. Sous la mer, au rang 20, le refus dit le chemin : le niveau de
 * plus s'ouvre sur la terre ferme, et la course à l'APEX est à un toucher (ADR 0115, décision 6).
 */
export function TopRankNote(props: {
  readonly state: PlayerState;
  readonly id: OrganelleId;
  readonly lang: Lang;
  /** Ferme la fiche et ouvre l'onglet voulu. */
  readonly onGo: (place: Place) => void;
}) {
  const { state, id, lang, onGo } = props;
  const note = topRankNote(state, id);
  if (note.kind === "maxed") {
    return (
      <p className="sheet-note" data-testid="sheet-maxed">
        {translate(lang, "sheet.maxed")}
      </p>
    );
  }
  return (
    <p className="storage-hint" data-testid="sheet-needs-land">
      <span>{fillText(translate(lang, "landRank.needsLand"), { n: note.level })}</span>
      <button
        type="button"
        className="link-button"
        data-testid="land-rank-go"
        onClick={() => {
          onGo(APEX_RACE_PLACE);
        }}
      >
        {translate(lang, "landRank.goApex")}
      </button>
    </p>
  );
}
