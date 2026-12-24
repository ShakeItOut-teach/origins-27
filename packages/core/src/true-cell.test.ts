import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  ZONE_COUNT,
  cellDistance,
  escortTrip,
  higherRivals,
  humanCard,
  oceanOrganisms,
  oceanRivals,
  organismZone,
  playerCell,
  raidOffer,
  seenOrganisms,
  withCrowd,
} from "./index";
import type { HumanCard, PlayerState } from "./index";
import { LATE, living, rivalOf, seenBy, slotOfRank } from "./true-cell.fixture";

const ORGANISMS = BALANCE.world.organisms;
const SURFACE = ZONE_COUNT - 1;

describe("un vrai joueur est vu dans sa zone, à sa case", () => {
  it("resté dans la première zone à la place du plus ambitieux, il n'est pas vu dans la quatrième", () => {
    const other = living(slotOfRank(0), 0);
    expect(organismZone(0, LATE)).toBe(SURFACE);
    const viewer = seenBy(living(slotOfRank(200), 0), other);
    const seen = seenOrganisms(viewer, LATE).find(({ slot }) => slot === other.slot);
    expect(seen).toMatchObject({ zone: 0, ...playerCell(other) });
    expect(rivalOf(higherRivals(viewer), other)).toBeUndefined();
    const rival = rivalOf(oceanRivals(viewer), other);
    if (rival === undefined) throw new Error("joueur invisible");
    const steps = Math.ceil(
      cellDistance(playerCell(viewer), playerCell(other)) / BALANCE.ocean.cellsPerStep,
    );
    expect(rival).toMatchObject({ human: true, zone: 0, steps: Math.max(1, steps) });
    expect(raidOffer(viewer, rival, viewer.now).durationMs).toBe(
      (BALANCE.rivals.raid.stepSeconds * rival.steps + BALANCE.hunt.strikeWindowSeconds) * 1000,
    );
    expect(escortTrip(viewer, other.slot)).not.toBeNull();
  });

  it("monté plus vite que l'organisme de sa place, il est hors d'atteinte d'en bas", () => {
    const other = living(slotOfRank(ORGANISMS - 1), SURFACE);
    expect(organismZone(ORGANISMS - 1, LATE)).toBe(0);
    const below = seenBy(living(slotOfRank(200), 0), other);
    expect(rivalOf(oceanRivals(below), other)).toBeUndefined();
    expect(rivalOf(higherRivals(below), other)).toMatchObject({ zone: SURFACE });
    expect(escortTrip(below, other.slot)).toBeNull();
    const beside = seenBy(living(slotOfRank(200), SURFACE), other);
    expect(rivalOf(oceanRivals(beside), other)).toMatchObject(playerCell(other));
  });

  it("à toute place et dans toute zone, les autres le voient là où son moteur le place", () => {
    const viewer = living(slotOfRank(200), 0);
    for (let zone = 0; zone < ZONE_COUNT; zone += 1) {
      const others = Array.from({ length: ORGANISMS }, (_, slot) => living(slot, zone)).filter(
        ({ slot }) => slot !== viewer.slot,
      );
      const seen = new Map(
        seenOrganisms(seenBy(viewer, ...others), LATE).map((organism) => [organism.slot, organism]),
      );
      for (const other of others) {
        expect(seen.get(other.slot)).toMatchObject({ zone, ...playerCell(other) });
      }
    }
  });

  it("un joueur déplacé reste à la case de son déplacement", () => {
    const place = { x: 125, y: 3 };
    const other: PlayerState = { ...living(slotOfRank(0), 0), place };
    const viewer = seenBy(living(slotOfRank(200), 0), other);
    expect(rivalOf(oceanRivals(viewer), other)).toMatchObject({ zone: 0, ...place });
  });

  it("une remontée change ce que voient les autres, même à l'instant de sa dernière vitrine", () => {
    const other = living(slotOfRank(0), 0);
    const up = { ...other, zone: 1 };
    const viewer = living(slotOfRank(200), 1);
    const before = rivalOf(oceanRivals(seenBy(viewer, other)), other);
    const after = rivalOf(oceanRivals(seenBy(viewer, up)), up);
    expect(before).toMatchObject({ zone: 0, ...playerCell(other) });
    expect(after).toMatchObject({ zone: 1, ...playerCell(up) });
  });

  it("une vitrine d'une zone inconnue laisse l'organisme de la place, sans erreur", () => {
    const other = living(slotOfRank(0), 0);
    const card: HumanCard = { ...humanCard(other), zone: 99 };
    const seen = seenOrganisms(withCrowd(living(slotOfRank(200), 0), { cards: [card] }), LATE);
    expect(seen).toEqual(oceanOrganisms(27, LATE));
  });
});
