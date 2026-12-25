import { describe, expect, it } from "vitest";
import { isTooSoon } from "./doubleSend";

describe("un double toucher ne fait pas naître deux fois", () => {
  it("le second, dans la foulée, est ignoré ; un vrai second ordre passe", () => {
    expect(isTooSoon(null, 1000)).toBe(false);
    expect(isTooSoon(1000, 1399)).toBe(true);
    expect(isTooSoon(1000, 1400)).toBe(false);
  });
});
