import { describe, expect, it } from "vitest";
import { sameMarks } from "./useSteady";

describe("un calcul qui n'est refait que si ce qui compte change (F-16)", () => {
  it("les mêmes repères, dans le même ordre", () => {
    const crowd = {};
    expect(sameMarks([1, "a", crowd], [1, "a", crowd])).toBe(true);
    expect(sameMarks([], [])).toBe(true);
  });

  it("un repère changé, en plus ou en moins", () => {
    expect(sameMarks([1, {}], [1, {}])).toBe(false);
    expect(sameMarks([1], [1, 2])).toBe(false);
    expect(sameMarks([1, 2], [1])).toBe(false);
  });
});
