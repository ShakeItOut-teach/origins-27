import { createPlayer, heroCellsNeeded, openHeroChests, boostsKept } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { HEROES, HERO_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { factIcons, line } from "./facts";
import { heroGainFact, revealFacts } from "./revealFacts";
import { revealsOf, summaryOf } from "./heroReveal";
import type { Reveal, SummaryState } from "./heroReveal";
import { revealSaid } from "./revealWords";

/** Ouvre `count` coffres par le moteur, et rend les cartes que l'écran montrera. */
function open(state: PlayerState, count: number) {
  const step = openHeroChests(state, count);
  if ("error" in step) throw new Error(step.error);
  return { state: step.state, reveals: revealsOf(step.events, state) };
}

const inState = (reveals: readonly Reveal[], wanted: SummaryState) =>
  summaryOf(reveals)
    .heroes.filter(({ state }) => state === wanted)
    .map(({ hero }) => hero);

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
      }
    }
  });

  it("le bilan compte les héros nouveaux, et donne à chacun ses propres essences", () => {
    for (const seed of [11, 12, 13, 14]) {
      const player = createPlayer(seed, 0, 1000);
      const { state, reveals } = open(player, HEROES.openAtOnce);
      const { heroes } = summaryOf(reveals);
      expect(inState(reveals, "unlocked")).toHaveLength(Object.keys(state.heroes.owned).length);
      expect(heroes.map(({ hero }) => hero).sort()).toEqual(
        [...new Set(reveals.map(({ hero }) => hero))].sort(),
      );
      for (const { hero, cells, gathered } of heroes) {
        const mine = reveals.filter((reveal) => reveal.hero === hero);
        expect(cells).toBe(mine.reduce((sum, reveal) => sum + reveal.cells, 0));
        expect(gathered).toBe(state.heroes.cells[hero]);
      }
    }
  });

  it("chaque carte garde le rang de son coffre et ses accélérateurs ; le bilan les additionne", () => {
    const player = { ...createPlayer(11, 0, 1000), boostMs: 0, startBoostMs: 0 };
    const step = openHeroChests(player, HEROES.openAtOnce);
    if ("error" in step) throw new Error(step.error);
    const reveals = revealsOf(step.events, player);
    const opened = step.events.flatMap((event) =>
      event.type === "heroChestOpened" ? [event] : [],
    );
    expect(reveals.map((reveal) => [reveal.rank, reveal.boosts])).toEqual(
      opened.map((event) => [event.rank, event.boosts]),
    );
    expect(summaryOf(reveals).boosts).toBe(boostsKept(step.state) - boostsKept(player));
    expect(summaryOf(reveals).boosts).toBeGreaterThan(0);
  });
});

/** Une partie dont les coffres d'arrivée sont déjà ouverts : des coffres ordinaires, de tout rang. */
function afterArrival(seed: number, owned: PlayerState["heroes"]["owned"] = {}): PlayerState {
  const player = createPlayer(seed, 0, 1000);
  return {
    ...player,
    tier: 8,
    heroes: { ...player.heroes, arrival: 0, chests: 10, opened: HEROES.arrivalChests, owned },
  };
}

describe("hors de l'arrivée, les cartes suivent toujours le moteur", () => {
  it("des coffres ordinaires : cellules et ambre comme dans l'état du moteur", () => {
    for (let seed = 0; seed < 40; seed++) {
      const player = afterArrival(seed);
      const { state, reveals } = open(player, 10);
      const last = new Map(reveals.map((reveal) => [reveal.hero, reveal]));
      for (const [hero, reveal] of last) {
        expect(reveal.gathered, `${hero}, graine ${String(seed)}`).toBe(state.heroes.cells[hero]);
      }
      expect(summaryOf(reveals).amber).toBe(state.heroes.amber - player.heroes.amber);
    }
  });

  it("un héros déjà à vous donne ses essences, jamais une étoile de lui-même", () => {
    const own = { level: 1, stars: 2, experience: 0 };
    const owned = Object.fromEntries(HERO_IDS.map((hero) => [hero, own]));
    let doubles = 0;
    for (let seed = 0; seed < 40; seed++) {
      const player = afterArrival(seed, owned);
      const { state, reveals } = open(player, 10);
      expect(inState(reveals, "unlocked")).toEqual([]);
      expect(state.heroes.owned).toEqual(owned);
      for (const reveal of reveals.filter((one) => one.kind !== "cells")) {
        expect(reveal.kind).toBe("double");
        expect(reveal.cells).toBe(reveal.need);
        expect(factIcons(revealFacts("fr", reveal))).not.toContainEqual(line("star"));
        doubles++;
      }
    }
    expect(doubles).toBeGreaterThan(0);
  });

  it("à cinq étoiles, ses essences ne promettent plus rien : ni jauge, ni compte", () => {
    const starred = (stars: number): Reveal[] => {
      const own = { level: 1, stars, experience: 0 };
      const owned = Object.fromEntries(HERO_IDS.map((hero) => [hero, own]));
      return open(afterArrival(5, owned), 10).reveals;
    };
    for (const stars of [HEROES.maxStars - 1, HEROES.maxStars])
      for (const reveal of starred(stars)) {
        const full = stars === HEROES.maxStars;
        expect(reveal.full).toBe(full);
        expect(heroGainFact("fr", reveal)).toHaveLength(full ? 1 : 2);
        expect(revealSaid("fr", reveal).includes("toutes ses étoiles")).toBe(full);
      }
  });

  it("avant le palier 4, les essences d'un héros à vous n'ont pas de but (F-03)", () => {
    for (const stars of [2, HEROES.maxStars]) {
      const own = { level: 1, stars, experience: 0 };
      const [known, unknown] = [HERO_IDS.slice(0, 7), HERO_IDS.slice(7)];
      const player = afterArrival(5, Object.fromEntries(known.map((hero) => [hero, own])));
      const early = { ...player, tier: HEROES.growTier - 1 };
      const reveals = [1, 2, 3, 4, 5, 6].flatMap(
        (seed) => open({ ...early, rngState: seed, seed }, 10).reveals,
      );
      const essences = reveals.filter((one) => one.kind === "cells");
      const mine = essences.filter((one) => known.includes(one.hero));
      const other = essences.filter((one) => unknown.includes(one.hero));
      expect(Math.min(mine.length, other.length)).toBeGreaterThan(0);
      for (const reveal of mine) {
        expect(heroGainFact("fr", reveal)).toHaveLength(1);
        expect(revealSaid("fr", reveal)).not.toMatch(/réunies sur|toutes ses étoiles/i);
      }
      for (const reveal of other) expect(heroGainFact("fr", reveal)).toHaveLength(2);
    }
  });

  it("l'ambre d'un coffre ne se montre pas tant que les héros ne grandissent pas (F-03)", () => {
    const player = { ...afterArrival(3), tier: 0 };
    const { state, reveals } = open(player, 5);
    expect(state.heroes.amber).toBeGreaterThan(0);
    expect(summaryOf(reveals).amber).toBe(0);
  });
});

describe("un héros déjà à vous se reconnaît, même en essences (ADR 0166)", () => {
  it("il est inconnu jusqu'au coffre qui le donne, puis connu", () => {
    let seen = 0;
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const player = createPlayer(seed, 0, 1000);
      const { reveals } = open(player, HEROES.openAtOnce);
      const owned = new Set<string>(Object.keys(player.heroes.owned));
      for (const reveal of reveals) {
        expect(reveal.known).toBe(owned.has(reveal.hero));
        if (reveal.kind !== "cells") owned.add(reveal.hero);
        if (reveal.known) seen++;
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe("le bilan sait quels héros restent à découvrir (ADR 0166)", () => {
  it("ce sont ceux que le moteur n'a pas donnés, quel que soit l'ordre des coffres", () => {
    const seen = { unknown: 0, owned: 0, gainedFirst: 0, gainedLast: 0 };
    for (let seed = 0; seed < 60; seed++) {
      const first = open(createPlayer(seed, 0, 1000), 1).state;
      const start = afterArrival(seed, first.heroes.owned);
      const cells = { ...start.heroes.cells };
      for (const hero of HERO_IDS) cells[hero] = Math.max(0, heroCellsNeeded(hero) - 12);
      const player = { ...start, heroes: { ...start.heroes, cells } };
      const { state, reveals } = open(player, 10);
      const toFind = inState(reveals, "toFind");
      const all = [...new Set(reveals.map(({ hero }) => hero))];
      expect(toFind.sort()).toEqual(
        all.filter((hero) => state.heroes.owned[hero] === undefined).sort(),
      );
      expect(inState(reveals, "owned").sort()).toEqual(
        all.filter((hero) => player.heroes.owned[hero] !== undefined).sort(),
      );
      for (const hero of all) {
        const kinds = reveals.filter((one) => one.hero === hero).map(({ kind }) => kind);
        if (player.heroes.owned[hero] !== undefined) seen.owned++;
        else if (toFind.includes(hero)) seen.unknown++;
        else if (kinds.length > 1) seen[kinds[0] === "cells" ? "gainedLast" : "gainedFirst"]++;
      }
    }
    expect(
      Object.values(seen).every((times) => times > 0),
      JSON.stringify(seen),
    ).toBe(true);
  });
});
