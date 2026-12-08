import { describe, expect, it } from "vitest";
import { RECHECK_MS, keptOne, keptPer } from "./recheck";

/** Une question qui compte combien de fois on la pose vraiment. */
function counter() {
  let asked = 0;
  return {
    ask: () => {
      asked += 1;
      return asked;
    },
    asked: () => asked,
  };
}

describe("une réponse gardée une seconde (QV-02 bis)", () => {
  it("pendant la même seconde, avec la même lecture, on ne redemande pas", () => {
    const kept = keptOne<number>();
    const question = counter();
    const reading = { key: "a", amounts: [5] };
    kept(1000, reading, question.ask);
    kept(1250, reading, question.ask);
    kept(1999, reading, question.ask);
    expect(question.asked()).toBe(1);
  });

  it("la seconde suivante, on redemande", () => {
    const kept = keptOne<number>();
    const question = counter();
    const reading = { key: "a", amounts: [5] };
    kept(1000, reading, question.ask);
    expect(kept(1000 + RECHECK_MS, reading, question.ask)).toBe(2);
  });

  it("un chantier lancé ou des réserves dépensées : on redemande tout de suite", () => {
    const kept = keptOne<number>();
    const question = counter();
    kept(1000, { key: "a", amounts: [5, 3] }, question.ask);
    expect(kept(1100, { key: "b", amounts: [5, 3] }, question.ask)).toBe(2);
    expect(kept(1200, { key: "b", amounts: [5, 2] }, question.ask)).toBe(3);
    // Des réserves qui montent attendent la seconde suivante.
    expect(kept(1300, { key: "b", amounts: [9, 2] }, question.ask)).toBe(3);
  });

  it("une réponse par objet : deux rapports ne se mélangent pas", () => {
    const kept = keptPer<number>();
    const question = counter();
    const reading = { key: "a", amounts: [] };
    const first = {};
    const second = {};
    expect(kept(first, 1000, reading, question.ask)).toBe(1);
    expect(kept(second, 1000, reading, question.ask)).toBe(2);
    expect(kept(first, 1500, reading, question.ask)).toBe(1);
  });
});
