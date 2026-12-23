import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { heroesPage } from "../game/buildingHomes";
import { noteGesture } from "../game/gestures";
import type { Place } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { GoMark } from "./GoMark";

export function HeroHouseLink(props: {
  readonly state: PlayerState;
  readonly id: OrganelleId;
  readonly lang: Lang;
  readonly onGo: (place: Place) => void;
}) {
  const page = heroesPage(props.state, props.id);
  if (page === null) return null;
  return (
    <button
      type="button"
      className="button button-quiet"
      data-testid="sheet-heroes"
      onClick={() => {
        noteGesture("buildingHomeLink");
        props.onGo(page);
      }}
    >
      {translate(props.lang, "building.heroesLink")}
      <GoMark />
    </button>
  );
}
