import { describe, expect, it } from "vitest";
import { isDoubleSend } from "./doubleSend";

describe("un double toucher sur « Naître »", () => {
  it("un second envoi juste après un lot est ignoré ; plus tard, non", () => {
    expect(isDoubleSend(null, 0)).toBe(false);
    expect(isDoubleSend({ count: 30, at: 1000 }, 1150)).toBe(true);
    expect(isDoubleSend({ count: 30, at: 1000 }, 1400)).toBe(false);
  });

  it("une par une, chaque toucher compte (ADR 0096)", () => {
    expect(isDoubleSend({ count: 1, at: 1000 }, 1150)).toBe(false);
  });
});
