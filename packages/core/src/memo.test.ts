import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { perSlot } from "./memo";
import { organismHue } from "./ocean";
import { WORLD_PLACES } from "./places";
import { organismHabits } from "./power";
import { organismProfile } from "./rivals";

describe("la mémoire des organismes", () => {
  function counted(): {
    calls: number[];
    read: (worldSeed: number, slot: number) => { v: number };
  } {
    const calls: number[] = [];
    const read = perSlot((worldSeed: number, slot: number) => {
      calls.push(slot);
      return { v: worldSeed * 1000 + slot };
    });
    return { calls, read };
  }

  it("ne calcule qu'une fois chaque place d'un même monde, et rend toujours la même réponse", () => {
    const { calls, read } = counted();
    expect(read(3, 12)).toEqual({ v: 3012 });
    expect(read(3, 12)).toBe(read(3, 12));
    expect(read(3, 13)).toEqual({ v: 3013 });
    expect(calls).toEqual([12, 13]);
  });

  it("oublie tout quand le monde change", () => {
    const { calls, read } = counted();
    read(3, 12);
    expect(read(4, 12)).toEqual({ v: 4012 });
    expect(read(3, 12)).toEqual({ v: 3012 });
    expect(calls).toEqual([12, 12, 12]);
  });

  it("calcule sans la retenir une place hors du monde", () => {
    const { calls, read } = counted();
    for (const slot of [-1, 1.5, WORLD_PLACES]) {
      read(3, slot);
      read(3, slot);
    }
    expect(calls).toHaveLength(6);
  });

  it("retient la dernière place d'invité comme les autres", () => {
    const { calls, read } = counted();
    read(3, WORLD_PLACES - 1);
    read(3, WORLD_PLACES - 1);
    expect(calls).toEqual([WORLD_PLACES - 1]);
  });

  it("gèle ce qu'elle retient : personne ne peut le changer pour les autres", () => {
    const { read } = counted();
    expect(Object.isFrozen(read(3, 12))).toBe(true);
  });

  it("B-30 : le portrait d'un organisme est le même, la mémoire pleine ou vidée", () => {
    const portraits = (world: number): unknown[] =>
      [0, 1, 250, BALANCE.world.organisms - 1].map((slot) => [
        organismHue(world, slot),
        organismProfile(world, slot),
        organismHabits(world, slot),
      ]);
    const fresh = portraits(27);
    const remembered = portraits(27);
    const other = portraits(28); // change de monde : la mémoire du monde 27 est vidée
    const refilled = portraits(27);
    expect(remembered).toEqual(fresh);
    expect(refilled).toEqual(fresh);
    expect(other).not.toEqual(fresh);
  });
});
