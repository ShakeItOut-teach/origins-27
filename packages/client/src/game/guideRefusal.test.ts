import { describe, expect, it } from "vitest";
import { QUIET, VOICE_GAP_MS, refusalOf, strayWord } from "./guideRefusal";

describe("un toucher refusé parle (ADR 0289)", () => {
  it("il dit où toucher ; pendant un trajet, que l'on attend ; sans rien d'éclairé, il se tait", () => {
    expect(strayWord({ isWait: false, isLit: true })).toBe("guide.refused");
    expect(strayWord({ isWait: true, isLit: false })).toBe("guide.refusedWait");
    expect(strayWord({ isWait: false, isLit: false })).toBeNull();
  });

  it("chaque toucher refusé s'écrit, mais la voix ne répète pas", () => {
    const first = refusalOf(QUIET, "guide.refused", 1_000);
    expect(first).toMatchObject({ word: "guide.refused", aloud: true });
    const again = refusalOf({ ...first, word: null }, "guide.refused", 3_000);
    expect(again).toMatchObject({ word: "guide.refused", aloud: false });
    const late = refusalOf({ ...again, word: null }, "guide.refused", 1_000 + VOICE_GAP_MS);
    expect(late.aloud).toBe(true);
    const other = refusalOf({ ...first, word: null }, "guide.refusedWait", 2_000);
    expect(other.aloud).toBe(true);
  });

  it("encore écrit, un autre toucher ne coupe pas la voix", () => {
    const first = refusalOf(QUIET, "guide.refused", 1_000);
    expect(refusalOf(first, "guide.refused", 1_200)).toBe(first);
  });
});
