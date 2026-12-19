import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { useContext } from "react";
import { SLOT_POSITION } from "../cell/slots";
import { cellSlots } from "../game/cellSlots";
import type { SlotLook } from "../game/cellSlots";
import { formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { NucleusMenuContext } from "../game/nucleusMenu";
import { isVisible } from "../game/unlock";
import { useHold } from "../game/useHold";
import { OrganelleGlyph } from "./OrganelleGlyph";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Le bâtiment touché : il mène à sa page, ou ouvre sa fiche (ADR 0125). */
  readonly onPick: (id: OrganelleId) => void;
}

/** Le niveau du Noyau, lisible d'un coup d'œil (G-06) : « Niv. 5 ». */
function SlotLevel({ slot, lang }: { readonly slot: SlotLook; readonly lang: Lang }) {
  return (
    <span className="slot-level" data-testid="nucleus-level">
      {`${translate(lang, "label.levelShort")} ${String(slot.level)}`}
    </span>
  );
}

/** Le minuteur du chantier en cours, sous son emplacement : « 45 s », « 1 min 30 », « 20 h 12 ». */
function SlotTimer({ ms, lang }: { readonly ms: number; readonly lang: Lang }) {
  return <span className="slot-timer">{formatDuration(ms, lang)}</span>;
}

/**
 * Le Noyau, au centre de la cellule (ADR 0104), avec son pictogramme gravé et son niveau. Les autres
 * bâtiments sont posés autour, sur la lame (ADR 0134, composant Slide). Un toucher mène à sa page ;
 * un appui long, le clic droit ou la touche Menu ouvrent le menu de la lame (ADR 0137).
 */
export function CellSlots({ state, lang, onPick }: Props) {
  const hold = useHold(useContext(NucleusMenuContext));
  if (!isVisible("buildSlots", state.tier)) return null;
  const timers = isVisible("constructionTimer", state.tier);
  const core = cellSlots(state).filter((slot) => slot.id === "nucleus");
  return core.map((slot) => (
    <button
      key={slot.id}
      type="button"
      className={`slot ${slot.looks}`}
      style={SLOT_POSITION[slot.id]}
      aria-label={translate(lang, `organelle.${slot.id}.name`)}
      data-testid={`slot-${slot.id}`}
      aria-keyshortcuts={hold === null ? undefined : "Shift+F10"}
      {...hold}
      onClick={() => {
        onPick(slot.id);
      }}
    >
      {slot.level > 0 || slot.endsAt !== null ? (
        <OrganelleGlyph id={slot.id} />
      ) : (
        <span className="plus">+</span>
      )}
      {slot.endsAt !== null && timers && <SlotTimer ms={slot.endsAt - state.now} lang={lang} />}
      {slot.level > 0 && slot.endsAt === null && (
        // Un niveau qui change remonte l'étiquette : elle sursaute.
        <SlotLevel key={slot.level} slot={slot} lang={lang} />
      )}
      {slot.queued > 0 && (
        <span className="slot-queue" data-testid={`slot-queue-${slot.id}`}>
          +{slot.queued}
        </span>
      )}
    </button>
  ));
}
