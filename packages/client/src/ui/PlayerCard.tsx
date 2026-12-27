import { isSpecimen } from "@o27/core";
import { zoneNameKey } from "@o27/data";
import { useState } from "react";
import type { ReactNode } from "react";
import { figureLabel } from "../game/portrait-stats";
import type { PlayerFacts } from "../game/playerFacts";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { PlayerFace } from "./PlayerFace";
import "./PlayerCard.css";

function Told({ lang, facts }: { readonly lang: Lang; readonly facts: PlayerFacts }) {
  const { name, place, banner } = facts;
  const isRobot = isSpecimen(name);
  if (!isRobot && place === null && banner === null) return null;
  return (
    <p className="player-told">
      {isRobot && (
        <span className="player-robot" data-testid="player-robot">
          {translate(lang, "organism.robot")}
        </span>
      )}
      {place !== null && (
        <span data-testid="player-zone">{translate(lang, zoneNameKey(place.zone))}</span>
      )}
      {banner !== null && (
        <span data-testid="player-banner">{translate(lang, `banner.${banner}.name`)}</span>
      )}
    </p>
  );
}

export function PlayerSpecies({ species = null }: Partial<Pick<PlayerFacts, "species">>) {
  const [wasNamed] = useState(species !== null);
  if (species === null && !wasNamed) return null;
  return (
    <p className="player-species" data-testid="player-species">
      {species ?? "\u00A0"}
    </p>
  );
}

export function PlayerCard(props: {
  readonly lang: Lang;
  readonly facts: PlayerFacts;
  readonly onMap: (() => void) | null;
  readonly isMapQuiet?: boolean;
  readonly isGone?: boolean;
  readonly children?: ReactNode;
}) {
  const { lang, facts, onMap, isMapQuiet = false, isGone = false } = props;
  const { look } = facts;
  const face =
    look.figure === null
      ? {}
      : { role: "img", "aria-label": translate(lang, figureLabel(look.figure)) };
  return (
    <div className="player" data-testid="player">
      <span className="player-face" data-testid="player-face" {...face}>
        <PlayerFace look={look} size="big" />
      </span>
      <Told lang={lang} facts={isGone ? { ...facts, place: null } : facts} />
      {onMap !== null && facts.place !== null && (
        <button
          type="button"
          className={`button${isMapQuiet ? " button-quiet" : ""}`}
          disabled={isGone}
          data-testid="player-map"
          onClick={onMap}
        >
          {translate(lang, "battle.foeAt.show")}
        </button>
      )}
      {props.children}
    </div>
  );
}
