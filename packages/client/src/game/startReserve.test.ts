import { DAY_MS, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { eventsNote, startReserveEndNotice, startReserveLine } from "./startReserve";

const SEASON = 1_800_000_000_000;
const LAST = BALANCE.startReserve.lastDay;

/** Une cellule qui produit du sucre et des briques, au jour `day` de la saison. */
function producer(day: number, hour = 12): PlayerState {
  const now = SEASON + (day - 1) * DAY_MS + hour * 3_600_000;
  const base = createPlayer(7, SEASON, now, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier: 4,
    organelles: { ...base.organelles, mitochondrion: 3, ribosome: 2 },
  };
}

/** Une cellule qui ne produit encore rien. */
function idle(day: number): PlayerState {
  const now = SEASON + (day - 1) * DAY_MS;
  const base = createPlayer(7, SEASON, now, { worldSeed: 27, slot: 4 });
  return { ...base, organelles: { ...base.organelles, mitochondrion: 0, ribosome: 0 } };
}

describe("la réserve de départ dans la fiche d'une ressource (ADR 0141, RD-01)", () => {
  it("du jour 1 au dernier jour, dit les heures gardées en plus et le dernier jour, lus dans les données", () => {
    for (const day of [1, 5, LAST]) {
      expect(startReserveLine(producer(day), "sugar", "fr")).toBe(
        `+${String(BALANCE.startReserve.hours)}\u00A0h de production jusqu’à la fin du jour ${String(LAST)}`,
      );
    }
    expect(startReserveLine(producer(1), "bricks", "en")).toBe(
      `+${String(BALANCE.startReserve.hours)}\u00A0h of production until the end of day ${String(LAST)}`,
    );
  });

  it("se tait le lendemain du dernier jour", () => {
    expect(startReserveLine(producer(LAST, 23), "sugar", "fr")).not.toBeNull();
    expect(startReserveLine(producer(LAST + 1, 0), "sugar", "fr")).toBeNull();
  });

  it("se tait pour les protéines, qui ne se produisent pas, et pour une ressource pas encore produite", () => {
    expect(startReserveLine(producer(2), "proteins", "fr")).toBeNull();
    expect(startReserveLine(idle(2), "sugar", "fr")).toBeNull();
  });
});

describe("l'annonce de la veille de la fin de la réserve de départ (ADR 0141, RD-01)", () => {
  it("le dernier jour, prévient que la réserve revient à sa taille ordinaire le lendemain", () => {
    expect(startReserveEndNotice(producer(LAST, 0), "fr")).toBe(
      "Demain, votre réserve revient à sa taille ordinaire.",
    );
    expect(startReserveEndNotice(producer(LAST, 23), "en")).toBe(
      "Tomorrow, your store goes back to its usual size.",
    );
  });

  it("se tait les autres jours", () => {
    expect(startReserveEndNotice(producer(LAST - 1, 23), "fr")).toBeNull();
    expect(startReserveEndNotice(producer(LAST + 1, 0), "fr")).toBeNull();
    expect(startReserveEndNotice(producer(1), "fr")).toBeNull();
  });

  it("se tait si aucune réserve ne garde plus que l'ordinaire", () => {
    expect(startReserveEndNotice(idle(LAST), "fr")).toBeNull();
  });
});

describe("le repère des événements : ce qu'il dit, et quand il s'ouvre de lui-même", () => {
  it("la veille, l'annonce et le réveil ; le calendrier seul, sans réveil ; avant lui, pas de repère", () => {
    const eve = eventsNote(producer(LAST), "fr");
    expect(eve?.reserveEnd).toBe(startReserveEndNotice(producer(LAST), "fr"));
    expect(eve?.wake).toBe(true);
    const before = producer(LAST - 1);
    expect(eventsNote({ ...before, tier: 6 }, "fr")).toEqual({ reserveEnd: null, wake: false });
    expect(eventsNote(before, "fr")).toBeNull();
  });
});
