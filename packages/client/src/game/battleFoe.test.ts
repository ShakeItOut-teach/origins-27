import * as core from "@o27/core";
import type { Report } from "@o27/core";
import { expect, it, vi } from "vitest";
import { battleFoe } from "./battleFoe";

vi.mock("@o27/core", async (original) => {
  const real = await original<typeof core>();
  return { ...real, rivalFace: vi.fn(real.rivalFace) };
});

const state = core.createPlayer(7, 0, 1_000, { worldSeed: 27, slot: 4 });

function report(kind: Report["kind"], who: string): Report {
  const none = { sugar: 0, bricks: 0, proteins: 0, lost: 0, troops: 0 };
  return { at: 0, kind, won: true, who, ...none };
}

it("une chasse ou une frappe ne cherche aucun visage de rival", () => {
  for (const [kind, who] of [
    ["hunt", "h:1:2"],
    ["hunt", "p:1:2:3"],
    ["hunt", "e:1:2:3"],
    ["leviathan", "e:1:2:3"],
  ] as const)
    battleFoe(state, report(kind, who));
  expect(core.rivalFace).not.toHaveBeenCalled();
  battleFoe(state, report("raid", "o:12"));
  expect(core.rivalFace).toHaveBeenCalledTimes(1);
});

it("une place d'invité sans vitrine est celle d'un joueur, une place ordinaire celle du monde", () => {
  for (const kind of ["raid", "defense"] as const) {
    expect(battleFoe(state, report(kind, "o:503")).camp).toBe("pvp");
    expect(battleFoe(state, report(kind, "o:12")).camp).toBe("pve");
  }
  expect(battleFoe(state, report("escort", "o:503")).camp).toBe("ally");
});
