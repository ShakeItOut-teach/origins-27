import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { arrivalVerb, followArrival } from "../game/buildingHomes";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { OrganelleGlyph } from "./OrganelleGlyph";
import "./ArrivalBand.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Le bâtiment touché dans la cellule pour arriver sur cette page. */
  readonly id: OrganelleId;
  /** Ouvre la fiche du bâtiment, sur la cellule. */
  readonly onOpen: (id: OrganelleId) => void;
  /** Sur la carte, l'océan prend tout l'écran : le bandeau se pose dessus. */
  readonly overMap: boolean;
}

/**
 * Le bandeau d'arrivée (ADR 0125) : en haut de la page où mène un bâtiment touché, son icône,
 * son nom et son niveau ; le toucher ouvre sa fiche, où on le monte. Il n'est là qu'en arrivant
 * du bâtiment : changer d'onglet ou de rubrique le retire.
 */
export function ArrivalBand({ state, lang, id, onOpen, overMap }: Props) {
  const t = (key: Parameters<typeof translate>[1]): string => translate(lang, key);
  return (
    <button
      type="button"
      className={`button button-quiet arrival-band${overMap ? " is-over-map" : ""}`}
      data-testid="building-arrival"
      onClick={() => {
        followArrival(id, onOpen);
      }}
    >
      <OrganelleGlyph id={id} />
      <span className="arrival-band-text">
        <strong className="arrival-band-name">{t(`organelle.${id}.name`)}</strong>
        <span className="arrival-band-level">
          {`${t("label.levelShort")} ${String(state.organelles[id])}`}
        </span>
        <span className="arrival-band-go">{t(arrivalVerb(state, id))}</span>
      </span>
    </button>
  );
}
