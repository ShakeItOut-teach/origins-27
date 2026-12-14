/**
 * Ce que l'océan dessine autour du joueur : les autres organismes (avec leur ton et leur
 * relation), les trajets de ses groupes en route, et celui du groupe qui vient l'attaquer. Sorti de `WorldView.tsx`, qui touchait ses
 * plafonds (C-03).
 */
import {
  findEvent,
  findPredator,
  gatherOffer,
  incomingRaid,
  playerDeposit,
  seenOrganisms,
  slotRelation,
} from "@o27/core";
import type { OceanCell, PlayerState, Rival } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { OceanScene } from "../cell/OceanCanvas";
import { filamentReach } from "./mapLayout";

type SceneOrganism = OceanScene["organisms"][number];
type SceneTrail = OceanScene["trails"][number];

/** Les organismes vus ce jour-là, sauf le joueur et la case qu'il occupe. */
export function sceneOrganisms(
  state: PlayerState,
  day: number,
  home: OceanCell,
  reachable: ReadonlyMap<string, Rival>,
): SceneOrganism[] {
  const organisms: SceneOrganism[] = [];
  for (const organism of seenOrganisms(state, day)) {
    if (organism.slot === state.slot) continue;
    if (organism.x === home.x && organism.y === home.y) continue;
    const id = `o:${String(organism.slot)}`;
    const closed = (state.placeReadyAt[id] ?? 0) > state.now;
    organisms.push({
      x: organism.x,
      y: organism.y,
      hue: organism.hue,
      tone: reachable.has(id) ? (closed ? "closed" : "reach") : "above",
      relation: slotRelation(state, organism.slot),
    });
  }
  return organisms;
}

/**
 * Les trajets en cours : l'attaque, la chasse, la récolte d'un gisement ; et le groupe d'un
 * organisme de l'océan qui vient attaquer le joueur, de sa case vers la cellule (ADR 0105).
 */
export function sceneTrails(
  state: PlayerState,
  reachable: ReadonlyMap<string, Rival>,
): SceneTrail[] {
  const { raid, hunt, expedition: trip } = state;
  const trails: SceneTrail[] = [];
  const raided = raid === null ? undefined : reachable.get(raid.rival);
  if (raid !== null && raided !== undefined) {
    trails.push({
      x: raided.x,
      y: raided.y,
      reach: filamentReach(
        { ...raid, leavesAt: raid.resolveAt },
        BALANCE.expedition.cancelSpeedup,
        state.now,
      ),
    });
  }
  // Le groupe est parti chasser un prédateur, ou affronter le Léviathan d'un événement.
  const hunted =
    hunt === null
      ? null
      : (findPredator(state.worldSeed, hunt.prey, hunt.startedAt) ??
        findEvent(state.worldSeed, hunt.prey, hunt.startedAt));
  if (hunt !== null && hunted !== null) {
    trails.push({
      x: hunted.x,
      y: hunted.y,
      reach: filamentReach(
        { ...hunt, leavesAt: hunt.resolveAt },
        BALANCE.expedition.cancelSpeedup,
        state.now,
      ),
    });
  }
  // Le gisement visé peut s'être vidé depuis le départ : on le retrouve à l'heure du départ.
  const tripTarget = trip === null ? null : playerDeposit(state, trip.place, trip.startedAt);
  if (trip !== null && tripTarget !== null) {
    const arrivesAt =
      trip.startedAt + gatherOffer(state, tripTarget, trip.startedAt).durationMs / 2;
    trails.push({
      x: tripTarget.x,
      y: tripTarget.y,
      reach: filamentReach(
        { ...trip, arrivesAt, leavesAt: arrivesAt },
        BALANCE.expedition.cancelSpeedup,
        state.now,
      ),
    });
  }
  const coming = incomingRaid(state);
  if (coming?.rival.startsWith("o:") === true) {
    trails.push({ x: coming.to.x, y: coming.to.y, reach: coming.progress, from: coming.from });
  }
  return trails;
}
