import { createPlayer } from "@o27/core";
import { BALANCE, GESTURES, HEROES, SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  ARRIVAL_STEPS_KEY,
  forgetArrival,
  needsArrival,
  newSteps,
  playPace,
  readArrivalSteps,
  saveArrivalSteps,
  screenGesture,
  screenPace,
  stepGesture,
} from "./arrival";
import { LAST_BIRTH_KEY } from "./birthMemory";
import { TABS_MET_KEY, TABS_MET_V1_KEY, TABS_TOLD_KEY } from "./tabsMet";
import { depthText, descentStops, goalFacts } from "./arrivalScreen";

const fresh = createPlayer(1, 1_800_000_000_000, 1_800_000_000_000, { worldSeed: 10, slot: 4 });

function shelf(value: string | null = null) {
  return {
    saved: value,
    getItem(): string | null {
      return this.saved;
    },
    setItem(_key: string, next: string): void {
      this.saved = next;
    },
  };
}

describe("l'arrivée se montre à une partie neuve (ADR 0147)", () => {
  it("ni pigment ni récolte : l'arrivée ; né, ou déjà récolté : jamais plus", () => {
    expect(needsArrival(fresh)).toBe(true);
    expect(needsArrival({ ...fresh, pigment: "madder" })).toBe(false);
    expect(needsArrival({ ...fresh, counters: { ...fresh.counters, harvests: 1 } })).toBe(false);
  });
});

describe("la descente, par paliers (G-29)", () => {
  it("de la terre ferme à la zone la plus profonde, les profondeurs de l'équilibrage", () => {
    const stops = descentStops();
    expect(stops).toHaveLength(BALANCE.ocean.zones.length + 1);
    expect(stops[0]?.depth).toBe(BALANCE.ocean.shoreDepth);
    expect(stops[0]?.zone).toBe(BALANCE.ocean.zones.length);
    expect(stops.at(-1)?.zone).toBe(0);
    expect(stops.at(-1)?.depth).toBe(BALANCE.ocean.zones[0]?.depth);
    const depths = stops.map((stop) => stop.depth);
    expect(depths).toEqual([...depths].sort((a, b) => a - b));
  });

  it("la profondeur écrite : la surface, puis sous la surface, l'espace insécable des textes", () => {
    expect(depthText("fr", 0)).toBe("0\u00a0m");
    expect(depthText("fr", 6000)).toBe("−6\u202f000\u00a0m");
    expect(depthText("en", 6000)).toBe("−6,000\u00a0m");
  });
});

describe("l'objectif en icônes et en chiffres (G-60)", () => {
  it("le niveau des organites pour sortir de l'eau, et les jours de la saison ; la phrase en entier", () => {
    const [level, days] = goalFacts("fr");
    expect(level?.parts[1]?.level).toBe(BALANCE.apex.allBuildingsLevel);
    expect(level?.label).toContain(String(BALANCE.apex.allBuildingsLevel));
    expect(days?.parts[0]?.text).toBe(String(SEASON_DAYS));
    expect(days?.label).toContain(String(SEASON_DAYS));
  });
});

describe("chaque pas de l'arrivée se mesure (C-17)", () => {
  it("l'allure d'un écran, l'allure d'un pas de jeu", () => {
    expect([screenPace(1_000), screenPace(10_000), screenPace(60_000)]).toEqual([
      "Fast",
      "Slow",
      "Late",
    ]);
    expect([playPace(60_000), playPace(10 * 60_000), playPace(30 * 60_000)]).toEqual([
      "Fast",
      "Slow",
      "Late",
    ]);
  });

  it("chaque geste compté existe dans la liste des gestes", () => {
    expect(GESTURES).toContain(stepGesture("Apex", "Fast"));
    expect(GESTURES).toContain("arriveSkip");
    expect(GESTURES).toContain("arriveHuntLate");
  });

  it("un pas fait est compté une fois, avec le temps depuis la naissance", () => {
    const bornAt = fresh.now;
    const opened = {
      ...fresh,
      now: bornAt + 2 * 60_000,
      heroes: { ...fresh.heroes, arrival: HEROES.arrivalChests - 1 },
    };
    const first = newSteps({ bornAt, counted: [] }, opened);
    expect(first.gestures).toEqual(["arriveChestsFast"]);
    expect(newSteps(first.memory, opened).gestures).toEqual([]);
    const later = {
      ...opened,
      now: bornAt + 12 * 60_000,
      counters: { ...opened.counters, harvests: 3 },
    };
    expect(newSteps(first.memory, later).gestures).toEqual(["arriveCellSlow"]);
  });

  it("rien n'est compté pour un joueur né avant cette mesure", () => {
    const old = { ...fresh, counters: { ...fresh.counters, harvests: 40 } };
    expect(newSteps({ bornAt: null, counted: [] }, old).gestures).toEqual([]);
  });

  it("la mémoire de l'arrivée se garde et se relit ; illisible, rien à compter", () => {
    const store = shelf();
    saveArrivalSteps(store, { bornAt: 5, counted: ["Cell", "Chests"] });
    expect(readArrivalSteps(store)).toEqual({ bornAt: 5, counted: ["Chests", "Cell"] });
    expect(readArrivalSteps(shelf("{abîmé"))).toEqual({ bornAt: null, counted: [] });
    expect(readArrivalSteps(shelf("3"))).toEqual({ bornAt: null, counted: [] });
    expect(readArrivalSteps(null)).toEqual({ bornAt: null, counted: [] });
    expect(ARRIVAL_STEPS_KEY).toBe("o27.arrivee.v1");
  });

  it("la partie change : l'appareil oublie l'arrivée, les onglets vus et la dernière naissance, rien d'autre", () => {
    const data = new Map([
      [ARRIVAL_STEPS_KEY, "{}"],
      [TABS_MET_KEY, "[]"],
      [TABS_MET_V1_KEY, "[]"],
      [LAST_BIRTH_KEY, '"toxic"'],
      [TABS_TOLD_KEY, "[]"],
      ["o27.partie-locale.v1", "x"],
    ]);
    forgetArrival({ removeItem: (key) => data.delete(key) });
    expect([...data.keys()]).toEqual(["o27.partie-locale.v1"]);
    expect(() => {
      forgetArrival({
        removeItem: () => {
          throw new Error("bloqué");
        },
      });
    }).not.toThrow();
  });
});

describe("le temps d'un écran de l'arrivée se lit à l'horloge injectée (F-18)", () => {
  it("une horloge qu'on avance fixe l'allure notée", () => {
    let clock = 1_000_000;
    const since = clock;
    clock += 2_000;
    expect(screenGesture("Apex", since, clock)).toBe("arriveApexFast");
    clock += 10_000;
    expect(screenGesture("Apex", since, clock)).toBe("arriveApexSlow");
    clock += 60_000;
    expect(screenGesture("Born", since, clock)).toBe("arriveBornLate");
  });
});
