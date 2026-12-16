import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { SLOT_POSITION } from "../cell/slots";
import { cellSlots } from "../game/cellSlots";
import type { SlotLook } from "../game/cellSlots";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { SlotTimer } from "./BuildQueue";
import { OrganelleGlyph } from "./OrganelleGlyph";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Le bâtiment touché : il mène à sa page, ou ouvre sa fiche (ADR 0125). */
  readonly onPick: (id: OrganelleId) => void;
}

/** Le niveau, lisible d'un coup d'œil sur chaque bâtiment (G-06) ; « Niv. 5 » pour le Noyau. */
function SlotLevel({ slot, lang }: { readonly slot: SlotLook; readonly lang: Lang }) {
  const core = slot.id === "nucleus";
  return (
    <span className="slot-level" data-testid={core ? "nucleus-level" : `slot-level-${slot.id}`}>
      {core ? `${translate(lang, "label.levelShort")} ${String(slot.level)}` : slot.level}
    </span>
  );
}

/**
 * Les médaillons des bâtiments, posés sur la cellule (ADR 0104) : le Noyau au centre, les autres
 * autour, chacun à sa place. Un bâtiment que le palier n'a pas encore ouvert n'existe pas à
 * l'écran. Une case libre porte « + » ; un bâtiment bâti, son pictogramme gravé et son niveau.
 */
export function CellSlots({ state, lang, onPick }: Props) {
  if (!isVisible("buildSlots", state.tier)) return null;
  const timers = isVisible("constructionTimer", state.tier);
  return cellSlots(state).map((slot) => (
    <button
      key={slot.id}
      type="button"
      className={`slot ${slot.looks}`}
      style={SLOT_POSITION[slot.id]}
      aria-label={translate(lang, `organelle.${slot.id}.name`)}
      data-testid={`slot-${slot.id}`}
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
