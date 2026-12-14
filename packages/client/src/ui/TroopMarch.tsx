import { playerCell } from "@o27/core";
import type { CSSProperties } from "react";
import type { PlayerState, Rival } from "@o27/core";
import { marchMotion, marchSpot, playerMarches } from "../game/troopMarch";
import type { Alive } from "../game/livingTroops";
import type { March } from "../game/troopMarch";
import { visibleSpot } from "../game/worldView";
import type { WorldCamera } from "../game/worldView";
import { ResourceIcon, TroopIcon } from "./icons";
import "./TroopMarch.css";

/** Le groupe va vers l'ouest de l'écran : les silhouettes, tête à droite, se retournent. */
function facesWest(march: March, home: { readonly x: number }): boolean {
  const ahead = march.to.x < home.x;
  return march.phase === "back" ? !ahead : ahead;
}

/**
 * Un groupe de cellules filles en route (ADR 0107, choix 10A, 11A, 13A) : au plus trois
 * silhouettes, chacune avec son rang, chacune qui avance à la façon de son modèle, dans le cerne simple du camp du
 * joueur. Au choc, le groupe se tient à côté de sa cible, pour qu'on puisse la toucher, et
 * pousse deux fois vers elle ; puis les sortes perdues
 * s'effacent, et les survivantes rentrent, avec le sucre si le combat est gagné. Ce n'est
 * qu'une image : l'issue est déjà calculée (ADR 0018).
 */
function MarchGroup(props: {
  readonly march: March;
  readonly point: { readonly x: number; readonly y: number };
  /** Vers sa cible, sur l'écran : le sens de la poussée au choc. */
  readonly heading: { readonly ux: number; readonly uy: number };
  readonly west: boolean;
  readonly motion: ReadonlyMap<string, Alive>;
}) {
  const { march, point } = props;
  const place = {
    left: `${String(point.x * 100)}%`,
    top: `${String(point.y * 100)}%`,
    "--march-ux": String(props.heading.ux),
    "--march-uy": String(props.heading.uy),
  } as CSSProperties;
  return (
    <span
      className={`troop-march is-${march.phase}${props.west ? " is-west" : ""}`}
      style={place}
      aria-hidden="true"
      data-testid={`march-${march.kind}`}
    >
      <span className="troop-march-push">
        <span className="troop-march-face">
          <span className="troop-march-group">
            {march.troops.map((id) => (
              <TroopIcon
                key={id}
                id={id}
                size={24}
                alive={props.motion.get(`${march.kind}:${id}`) ?? "still"}
              />
            ))}
            {march.lost.map((id) => (
              <span key={`lost-${id}`} className="troop-march-lost" data-testid="march-lost">
                <TroopIcon id={id} size={24} />
              </span>
            ))}
            {march.loot && (
              <span className="troop-march-loot" data-testid="march-loot">
                <ResourceIcon id="sugar" />
              </span>
            )}
          </span>
        </span>
      </span>
    </span>
  );
}

/** Les groupes du joueur en route sur la partie visible de l'océan. */
export function TroopMarches(props: {
  readonly state: PlayerState;
  readonly camera: WorldCamera;
  readonly aspect: number;
  readonly reachable: ReadonlyMap<string, Rival>;
}) {
  const { state, camera, aspect } = props;
  const home = playerCell(state);
  const marches = playerMarches(state, props.reachable);
  const motion = marchMotion(marches);
  return (
    <>
      {marches.map((march) => {
        const spot = marchSpot(march, home, camera.span);
        const point = spot === null ? null : visibleSpot(camera, spot.x, spot.y, aspect);
        if (point === null || march.troops.length + march.lost.length === 0) return null;
        return (
          <MarchGroup
            key={march.kind}
            march={march}
            point={point}
            heading={spot ?? { ux: 0, uy: 0 }}
            west={facesWest(march, home)}
            motion={motion}
          />
        );
      })}
    </>
  );
}
