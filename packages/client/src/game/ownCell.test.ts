import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { portraitShape } from "../cell/portraitShape";
import { ownCell } from "./ownCell";

const BORN = createPlayer(1, 0, 4);
const membrane = (change: Partial<PlayerState> = {}): string =>
  portraitShape(ownCell({ ...BORN, ...change }).seed, "membrane").ring(1);

describe("sa cellule, telle que son portrait la dessine (ADR 0191)", () => {
  it("deux places donnent deux membranes, la même place garde la sienne", () => {
    expect(membrane({ slot: 5 })).not.toBe(membrane());
    expect(membrane({ seed: 77 })).toBe(membrane());
  });

  it("un autre pigment change la teinte, pas la membrane", () => {
    expect(membrane({ pigment: "cobalt" })).toBe(membrane({ pigment: "madder" }));
    expect(ownCell({ ...BORN, pigment: "cobalt" }).hue).not.toBe(
      ownCell({ ...BORN, pigment: "madder" }).hue,
    );
  });
});
