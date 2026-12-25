import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { clearOfOthers } from "./nearest";

const { clearance } = BALANCE.ocean.move;
const cell = { x: 40, y: 40 };
const beside = { slot: 7, x: 40 + clearance - 1, y: 40 };
const apart = { slot: 8, x: 40 + clearance, y: 40 };

describe("une case libre des autres organismes", () => {
  it("refuse une case trop près d'un autre, même s'il est le dernier de la liste", () => {
    expect(clearOfOthers([apart, beside], 3, cell)).toBe(false);
  });

  it("accepte une case à la distance voulue de tous", () => {
    expect(clearOfOthers([apart], 3, cell)).toBe(true);
  });

  it("ne compte pas l'organisme de sa propre place", () => {
    expect(clearOfOthers([apart, beside], beside.slot, cell)).toBe(true);
  });
});
