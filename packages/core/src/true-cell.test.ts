import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  ZONE_COUNT,
  advance,
  cellDistance,
  cellIn,
  escortTrip,
  higherRivals,
  humanCard,
  isAlly,
  nearRivals,
  oceanOrganisms,
  oceanRivals,
  organismZone,
  playerCell,
  raidOffer,
  seenOrganism,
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

  it("une place se retrouve à la case de sa vitrine ; un invité sans vitrine, nulle part", () => {
    const other = living(slotOfRank(0), 0);
    const viewer = living(slotOfRank(200), 0);
    const { slot } = other;
    expect(seenOrganism(seenBy(viewer, other), slot)).toMatchObject({
      slot,
      zone: 0,
      ...playerCell(other),
    });
    expect(seenOrganism(viewer, slot)).toEqual(
      oceanOrganisms(27, LATE).find((organism) => organism.slot === slot),
    );
    expect(seenOrganism(viewer, ORGANISMS)).toBeUndefined();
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

describe("entouré de vrais joueurs restés dans la première zone", () => {
  const HOUR = 3_600_000;
  const WARNING = BALANCE.rivals.incoming.warningMinutes * 60_000;
  const alone = living(slotOfRank(200), 0);
  const home = playerCell(alone);
  const arrives = alone.now + HOUR;
  const around = Array.from({ length: ORGANISMS }, (_, slot) => slot)
    .filter((slot) => slot !== alone.slot)
    .sort((one, other) => away(one) - away(other))
    .slice(0, BALANCE.rivals.count)
    .map((slot) => living(slot, 0));
  const threatened: PlayerState = {
    ...alone,
    shieldUntil: 0,
    nightStart: null,
    nextRaidAt: arrives,
  };
  const announced = advance(seenBy(threatened, ...around), arrives - WARNING).state;
  const attacker = oceanRivals(announced).find(({ id }) => id === announced.incoming?.rival);

  function away(slot: number): number {
    return cellDistance(home, cellIn(alone.worldSeed, slot, 0));
  }

  const reasons = (state: PlayerState) =>
    advance(state, arrives).events.flatMap((event) =>
      event.type === "attackTurnedBack" ? [event.reason] : [],
    );

  it("un joueur est encore attaqué par un organisme simulé, à l'heure dite", () => {
    expect(nearRivals(announced)).toHaveLength(BALANCE.rivals.count);
    expect(nearRivals(announced).every((rival) => rival.human)).toBe(true);
    if (attacker === undefined) throw new Error("aucune attaque annoncée");
    expect(announced.incoming?.arrivesAt).toBe(arrives);
    expect(attacker.human).toBe(false);
    expect(isAlly(announced, attacker)).toBe(false);
    const fights = advance(announced, arrives).events.filter(
      ({ type }) => type === "attackSuffered" || type === "attackRepelled",
    );
    expect(fights).toMatchObject([{ rival: attacker.id, at: arrives }]);
  });

  it("l'attaquant annoncé au-delà des six voisins dit pourquoi il fait demi-tour", () => {
    if (attacker === undefined) throw new Error("aucune attaque annoncée");
    expect(nearRivals(announced)).not.toContain(attacker);
    const taken = seenBy(announced, ...around, living(Number(attacker.id.slice(2)), 0));
    expect(reasons(taken)).toEqual(["human"]);
    const { alliance } = announced;
    const { banner } = attacker;
    if (alliance === null || banner === null) throw new Error("bannières attendues");
    expect(reasons({ ...announced, alliance: { ...alliance, banner } })).toEqual(["ally"]);
  });
});
