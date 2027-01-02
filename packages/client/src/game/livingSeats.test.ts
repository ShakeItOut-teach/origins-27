import { describe, expect, it } from "vitest";
import type { RingSlot } from "./cellSlots";
import { isLiving, livingSeats } from "./livingSeats";

const slot = (id: RingSlot["id"], level: number, endsAt: number | null = null): RingSlot => ({
  id,
  level,
  endsAt,
  queued: 0,
  looks: "",
});

describe("qui bouge sur la lame (ADR 0292)", () => {
  it("un bâtiment construit, jamais une place vide ni un chantier", () => {
    expect(isLiving(slot("wall", 1))).toBe(true);
    expect(isLiving(slot("wall", 0))).toBe(false);
    expect(isLiving(slot("wall", 0, 5000))).toBe(false);
    expect(isLiving(slot("wall", 3, 5000))).toBe(false);
  });

  it("la liste change quand un bâtiment naît, entre en chantier ou prend une couleur", () => {
    const slots = [slot("cilia", 2), slot("wall", 0), slot("nursery", 4, 9000)];
    expect(livingSeats(slots, {})).toBe("cilia:");
    expect(livingSeats(slots, { cilia: "ochre", wall: "ochre" })).toBe("cilia:ochre");
    expect(livingSeats([slot("wall", 0)], {})).toBe("");
  });
});
