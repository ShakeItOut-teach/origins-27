import { describe, expect, it } from "vitest";
import { FIRST_STEP, capsuleStep, capsulesLeft, hasSummary, nextWord } from "./capsuleSteps";
import type { CapsuleAction, CapsuleSteps } from "./capsuleSteps";

describe("une capsule à la fois, même à la suite (« on ouvre un coffre par un coffre »)", () => {
  const run = (actions: readonly CapsuleAction[], total: number) =>
    actions.reduce<CapsuleSteps>((steps, action) => capsuleStep(steps, action, total), FIRST_STEP);

  it("touchée, elle vibre ; touchée encore, ou le temps passé, elle s'ouvre", () => {
    expect(run(["touch"], 2)).toMatchObject({ index: 0, moment: "shaking" });
    expect(run(["touch", "touch"], 2)).toMatchObject({ index: 0, moment: "open" });
    expect(run(["touch", "tick"], 2)).toMatchObject({ index: 0, moment: "open" });
  });

  it("personne n'a touché : elle reste fermée, le temps ne l'ouvre pas", () => {
    expect(run(["tick", "tick"], 2)).toEqual(FIRST_STEP);
  });

  it("« suivante » fait vibrer la capsule d'après, puis mène au bilan", () => {
    expect(run(["touch", "tick", "next"], 2)).toMatchObject({ index: 1, moment: "shaking" });
    expect(run(["touch", "tick", "next", "tick", "next"], 2)).toMatchObject({ done: true });
  });

  it("« suivant » ne saute jamais une capsule encore fermée ou qui vibre", () => {
    expect(run(["next", "chain"], 3)).toEqual(FIRST_STEP);
    expect(run(["touch", "next"], 3)).toMatchObject({ index: 0, moment: "shaking" });
  });

  it("ouverte, le temps ne la quitte pas sans « à la suite »", () => {
    expect(run(["touch", "tick", "tick"], 3)).toMatchObject({ index: 0, moment: "open" });
  });

  it("à la suite, chaque capsule vibre puis s'ouvre, une à une", () => {
    const seen: string[] = [];
    let steps = run(["touch", "tick", "chain"], 3);
    while (!steps.done) {
      seen.push(`${String(steps.index)}${steps.moment}`);
      steps = capsuleStep(steps, "tick", 3);
    }
    expect(seen).toEqual(["1shaking", "1open", "2shaking", "2open"]);
  });

  it("à la suite, « suivante » passe sans attendre et la suite continue", () => {
    expect(run(["touch", "tick", "chain", "tick", "next"], 5)).toMatchObject({
      index: 2,
      moment: "shaking",
      chain: true,
    });
  });

  it("« tout » va droit au bilan, depuis une capsule ouverte ou qui vibre, jamais d'une fermée (ADR 0289)", () => {
    expect(run(["touch", "tick", "all"], 10)).toMatchObject({ index: 0, done: true, chain: false });
    expect(run(["touch", "all"], 10)).toMatchObject({ done: true });
    expect(run(["all"], 10)).toEqual(FIRST_STEP);
  });

  it("un seul coffre n'a pas de bilan, plusieurs en ont un", () => {
    expect([1, 2, 10].map(hasSummary)).toEqual([false, true, true]);
    expect([1, 2, 10].map((total) => nextWord(0, total))).toEqual([
      "action.continue",
      "hero.summary",
      "hero.summary",
    ]);
    expect(nextWord(1, 2)).toBe("hero.next");
  });

  it("le reste à ouvrir se compte après la capsule montrée", () => {
    expect(capsulesLeft(FIRST_STEP, 10)).toBe(9);
    expect(capsulesLeft({ ...FIRST_STEP, index: 9 }, 10)).toBe(0);
  });
});
