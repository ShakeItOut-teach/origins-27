import { describe, expect, it } from "vitest";
import {
  BALANCE,
  MAX_RELEASED_TIER,
  TROOP_IDS,
  TUTORIALS,
  TUTORIAL_MARKS,
  TUTORIAL_PLACES,
} from "@o27/data";
import {
  MARK_SELECTORS,
  TUTORIAL_PLACE_OF,
  canReach,
  canTeach,
  isAtPlace,
  placeSelector,
  troopsOf,
} from "./tutorialMarks";

/** Le code de l'interface, tests exclus. */
const code = Object.values(
  import.meta.glob<string>(["../**/*.{ts,tsx}", "!../**/*.test.ts"], {
    query: "?raw",
    import: "default",
    eager: true,
  }),
).join("\n");

/**
 * Écrit tel quel, ou construit : `slot-${id}` écrit `slot-nucleus`. Les boutons gravés de la goutte
 * et de l'océan (`LensGlyphButton`, ADR 0090) reçoivent leur marque par `testId="…"`.
 */
function isWritten(name: string): boolean {
  const fixed = [
    `data-testid="${name}`,
    `data-testid={\`${name}`,
    `testId: \`${name}`,
    `testId="${name}"`,
  ];
  const built = [...name.matchAll(/-/g)].flatMap(({ index }) => {
    const prefix = name.slice(0, index + 1);
    return [`data-testid={\`${prefix}\${`, `testId: \`${prefix}\${`];
  });
  return [...fixed, ...built].some((written) => code.includes(written));
}

/** Le début de chaque balise qui porte cette marque, écrite telle quelle ou construite. */
function tagsWith(name: string, isPrefix: boolean): string[] {
  // Un nom exact s'arrête au guillemet : `cell` n'est pas `cell-caption`.
  const close = isPrefix ? "" : '"';
  const written = [
    `data-testid="${name}${close}`,
    `data-testid={\`${name}`,
    `testId="${name}${close}`,
  ].concat(
    [...name.matchAll(/-/g)].map(({ index }) => `data-testid={\`${name.slice(0, index + 1)}\${`),
  );
  return written.flatMap((text) => {
    const tags: string[] = [];
    for (let at = code.indexOf(text); at >= 0; at = code.indexOf(text, at + 1)) {
      const before = code.slice(Math.max(0, at - 3000), at);
      const open = [...before.matchAll(/<[a-zA-Z]/g)].at(-1)?.index ?? 0;
      tags.push(before.slice(open));
    }
    return tags;
  });
}

const everything = { tier: MAX_RELEASED_TIER, inAlliance: true };

describe("les cellules d'un rang", () => {
  const named = (selector: string): string[] =>
    [...selector.matchAll(/data-testid="train-([a-zA-Z]+)"/g)].map(([, troop]) => troop ?? "");

  it("« rang 2 » et « rang 3 » n'entourent que les cellules de ce rang, toutes", () => {
    const two = named(MARK_SELECTORS.trainRankTwo);
    const three = named(MARK_SELECTORS.trainRankThree);
    expect(two.length).toBeGreaterThan(0);
    expect(three.length).toBeGreaterThan(0);
    expect(two).toEqual(troopsOf("rank2Troops"));
    expect(three).toEqual(troopsOf("higherRanks"));
    const first = TROOP_IDS[0];
    expect(two).not.toContain(first);
    expect(three).not.toContain(first);
    expect(two.filter((troop) => three.includes(troop))).toEqual([]);
    const tiers = new Map(
      Object.entries(BALANCE.troops).map(([troop, data]) => [troop, data.tier]),
    );
    expect(new Set(two.map((troop) => tiers.get(troop))).size).toBe(1);
    expect(new Set(three.map((troop) => tiers.get(troop))).size).toBe(1);
  });
});

describe("les repères des tutos à l'écran", () => {
  it("chaque repère vise un `data-testid` qui existe dans l'interface", () => {
    for (const mark of TUTORIAL_MARKS) {
      const names = [...MARK_SELECTORS[mark].matchAll(/data-testid\^?="([^"]+)"/g)].map(
        ([, name]) => name ?? "",
      );
      expect(names.length, mark).toBeGreaterThan(0);
      for (const name of names) {
        expect(isWritten(name), `${mark} : ${name}`).toBe(true);
      }
    }
  });

  it("chaque repère se touche : un bouton, ou un élément qui joue le rôle de bouton", () => {
    for (const mark of TUTORIAL_MARKS) {
      const selector = MARK_SELECTORS[mark];
      for (const [, prefix, name = ""] of selector.matchAll(/data-testid(\^?)="([^"]+)"/g)) {
        const touchable = tagsWith(name, prefix === "^").map(
          (tag) =>
            tag.startsWith("<button") ||
            tag.includes('"button"') ||
            // Un bouton gravé de la goutte ou de l'océan (ADR 0090) est un <button>.
            tag.startsWith("<LensGlyphButton"),
        );
        // Un sélecteur qui commence par `button` écarte lui-même les autres éléments du même
        // préfixe (`slot-queue-…`) : il suffit qu'un bouton porte la marque, si elle est écrite
        // dans un composant (les arbres de recherche la posent par `testId`, sur un bouton).
        if (selector.startsWith("button")) {
          const byTree = code.includes(`testId: \`${name}`);
          expect(touchable.includes(true) || byTree, `${mark} : ${name}`).toBe(true);
        } else {
          expect(touchable.length, `${mark} : ${name}`).toBeGreaterThan(0);
          expect(touchable, `${mark} : ${name}`).not.toContain(false);
        }
      }
    }
  });

  it("chaque endroit est un onglet et une rubrique qui existent en fin de saison", () => {
    for (const place of TUTORIAL_PLACES) {
      expect(canReach(place, everything), place).toBe(true);
      const { tab, rubric } = TUTORIAL_PLACE_OF[place];
      expect(code, place).toContain("data-testid={`tab-${tab}`}");
      if (rubric !== null) expect(code, place).toContain("data-testid={`rubric-${rubric}`}");
      expect(tab).not.toBe("");
    }
  });

  it("sait si l'on est à un endroit", () => {
    expect(isAtPlace({ tab: "cell", rubric: null }, "cell")).toBe(true);
    expect(isAtPlace({ tab: "map", rubric: "chart" }, "map")).toBe(true);
    expect(isAtPlace({ tab: "map", rubric: "events" }, "map")).toBe(false);
    expect(isAtPlace({ tab: "map", rubric: "events" }, "events")).toBe(true);
  });

  it("sans alliance, pas de tuto qui passe par l'alliance ; tôt, pas d'onglet fermé", () => {
    const alone = { tier: MAX_RELEASED_TIER, inAlliance: false };
    const helpAlly = TUTORIALS.find((tutorial) => tutorial.id === "HelpAlly");
    expect(helpAlly && canTeach(helpAlly.steps, alone)).toBe(false);
    expect(helpAlly && canTeach(helpAlly.steps, everything)).toBe(true);
    expect(canReach("rivals", { tier: 0, inAlliance: false })).toBe(false);
    for (const tutorial of TUTORIALS) expect(canTeach(tutorial.steps, everything)).toBe(true);
  });

  it("l'anneau mène à l'onglet, puis à la rubrique", () => {
    expect(placeSelector({ tab: "cell", rubric: null }, "contest")).toBe(
      '[data-testid="tab-quests"]',
    );
    expect(placeSelector({ tab: "quests", rubric: "quests" }, "contest")).toBe(
      '[data-testid="rubric-contest"]',
    );
    expect(placeSelector({ tab: "map", rubric: "chart" }, "cell")).toBe('[data-testid="tab-cell"]');
  });
});
