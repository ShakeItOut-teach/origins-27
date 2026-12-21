import { createPlayer, openHeroChests } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { HEROES, HERO_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { FIRST_STEP, capsuleStep, capsulesLeft } from "./capsuleSteps";
import type { CapsuleSteps } from "./capsuleSteps";
import { factIcons, line } from "./facts";
import { revealFacts } from "./heroFacts";
import { revealsOf, summaryOf } from "./heroReveal";

/** Ouvre `count` coffres par le moteur, et rend les cartes que l'écran montrera. */
function open(state: PlayerState, count: number) {
  const step = openHeroChests(state, count);
  if ("error" in step) throw new Error(step.error);
  return { state: step.state, reveals: revealsOf(step.events, state.heroes) };
}

describe("les capsules montrent ce que le moteur a tiré (ADR 0139)", () => {
  it("une carte par coffre ouvert, dans l'ordre, rien de plus", () => {
    const player = createPlayer(7, 0, 1000);
    const { reveals } = open(player, HEROES.openAtOnce);
    expect(reveals).toHaveLength(HEROES.openAtOnce);
    expect(reveals.every((reveal) => reveal.arrival)).toBe(true);
  });

  it("le premier coffre d'arrivée donne un héros entier, nouveau", () => {
    const player = createPlayer(3, 0, 1000);
    const [first] = open(player, 1).reveals;
    expect(first?.kind).toBe("new");
    expect(first?.cells).toBe(0);
  });

  it("les cellules s'additionnent d'une carte à l'autre, comme dans le moteur", () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const player = createPlayer(seed, 0, 1000);
      const { state, reveals } = open(player, HEROES.openAtOnce);
      const last = new Map(reveals.map((reveal) => [reveal.hero, reveal]));
      for (const [hero, reveal] of last) {
        expect(reveal.gathered, `${hero}, graine ${String(seed)}`).toBe(state.heroes.cells[hero]);
        expect(reveal.stars).toBe(state.heroes.owned[hero]?.stars ?? 0);
      }
    }
  });

  it("le bilan compte les héros nouveaux et les cellules", () => {
    const player = createPlayer(11, 0, 1000);
    const { state, reveals } = open(player, HEROES.openAtOnce);
    const summary = summaryOf(reveals);
    expect(summary.newHeroes.length).toBe(Object.keys(state.heroes.owned).length);
    expect(summary.cells).toBe(reveals.reduce((sum, reveal) => sum + reveal.cells, 0));
  });

  it("chaque carte garde le rang de son coffre et ses accélérateurs ; le bilan les additionne", () => {
    const player = createPlayer(11, 0, 1000);
    const step = openHeroChests(player, HEROES.openAtOnce);
    if ("error" in step) throw new Error(step.error);
    const reveals = revealsOf(step.events, player.heroes);
    const opened = step.events.flatMap((event) =>
      event.type === "heroChestOpened" ? [event] : [],
    );
    expect(reveals.map((reveal) => [reveal.rank, reveal.boosts])).toEqual(
      opened.map((event) => [event.rank, event.boosts]),
    );
    expect(summaryOf(reveals).boosts).toBe(step.state.boosts - player.boosts);
    expect(summaryOf(reveals).boosts).toBeGreaterThan(0);
  });
});

/** Une partie dont les coffres d'arrivée sont déjà ouverts : des coffres ordinaires, de tout rang. */
function afterArrival(seed: number, owned: PlayerState["heroes"]["owned"] = {}): PlayerState {
  const player = createPlayer(seed, 0, 1000);
  return {
    ...player,
    heroes: { ...player.heroes, arrival: 0, chests: 10, opened: HEROES.arrivalChests, owned },
  };
}

describe("hors de l'arrivée, les cartes suivent toujours le moteur", () => {
  it("des coffres ordinaires : cellules, étoiles et ambre comme dans l'état du moteur", () => {
    for (let seed = 0; seed < 40; seed++) {
      const player = afterArrival(seed);
      const { state, reveals } = open(player, 10);
      const last = new Map(reveals.map((reveal) => [reveal.hero, reveal]));
      for (const [hero, reveal] of last) {
        expect(reveal.gathered, `${hero}, graine ${String(seed)}`).toBe(state.heroes.cells[hero]);
        expect(reveal.stars).toBe(state.heroes.owned[hero]?.stars ?? 0);
      }
      expect(summaryOf(reveals).amber).toBe(state.heroes.amber - player.heroes.amber);
    }
  });

  it("un héros déjà à cinq étoiles donne de l'ambre, jamais une étoile de plus", () => {
    const full = { level: 1, stars: HEROES.maxStars, absorbed: 0 };
    const owned = Object.fromEntries(HERO_IDS.map((hero) => [hero, full]));
    let formed = 0;
    for (let seed = 0; seed < 40; seed++) {
      const player = afterArrival(seed, owned);
      const { state, reveals } = open(player, 10);
      const summary = summaryOf(reveals);
      expect(summary.stars).toBe(0);
      expect(summary.amber).toBe(state.heroes.amber - player.heroes.amber);
      for (const reveal of reveals.filter((one) => one.kind !== "cells")) {
        expect(reveal.amber).toBeGreaterThan(0);
        const icons = factIcons(revealFacts("fr", reveal));
        expect(icons).toContainEqual(line("amber"));
        expect(icons).not.toContainEqual(line("star"));
        expect(
          revealFacts("fr", reveal)
            .map((fact) => fact.label)
            .join(" "),
        ).not.toMatch(/vous rejoint/);
        if (reveal.kind === "formed") formed++;
      }
    }
    expect(formed).toBeGreaterThan(0);
  });
});

describe("une capsule à la fois, même à la suite (« on ouvre un coffre par un coffre »)", () => {
  const run = (actions: readonly ("open" | "next" | "chain" | "tick")[], total: number) =>
    actions.reduce<CapsuleSteps>((steps, action) => capsuleStep(steps, action, total), FIRST_STEP);

  it("ouvrir, puis passer à la suivante, puis le bilan", () => {
    expect(run(["open"], 2)).toMatchObject({ index: 0, open: true, done: false });
    expect(run(["open", "next"], 2)).toMatchObject({ index: 1, open: false });
    expect(run(["open", "next", "open", "next"], 2)).toMatchObject({ done: true });
  });

  it("« suivant » ne saute jamais une capsule encore fermée", () => {
    expect(run(["next", "next"], 3)).toEqual(FIRST_STEP);
  });

  it("à la suite, chaque capsule passe fermée puis ouverte, une à une", () => {
    const seen: string[] = [];
    let steps = run(["open", "chain"], 3);
    while (!steps.done) {
      seen.push(`${String(steps.index)}${steps.open ? "o" : "f"}`);
      steps = capsuleStep(steps, "tick", 3);
    }
    expect(seen).toEqual(["1f", "1o", "2f", "2o"]);
  });

  it("le reste à ouvrir se compte après la capsule montrée", () => {
    expect(capsulesLeft(FIRST_STEP, 10)).toBe(9);
    expect(capsulesLeft({ ...FIRST_STEP, index: 9 }, 10)).toBe(0);
  });
});
