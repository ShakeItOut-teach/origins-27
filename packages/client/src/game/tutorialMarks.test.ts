import { describe, expect, it } from "vitest";
import { MAX_RELEASED_TIER, TUTORIALS, TUTORIAL_MARKS, TUTORIAL_PLACES } from "@o27/data";
import {
  MARK_SELECTORS,
  canReach,
  canTeach,
  isAtPlace,
  placeSelector,
  tutorialTabs,
} from "./tutorialMarks";
import { shownTabs } from "./tabsMet";
import { ringTarget } from "./tutorial";
import type { Tab } from "./tabs";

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
    return [`data-testid={\`${prefix}\${`, `testId: \`${prefix}\${`, `testId={\`${prefix}\${`];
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
    [...name.matchAll(/-/g)].flatMap(({ index }) => {
      const built = `{\`${name.slice(0, index + 1)}\${`;
      return [`data-testid=${built}`, `testId=${built}`];
    }),
  );
  return written.flatMap((text) => {
    const tags: string[] = [];
    for (let at = code.indexOf(text); at >= 0; at = code.indexOf(text, at + 1)) {
      // Un sélecteur écrit dans une chaîne (`[data-testid="…"]`) cherche la marque, il ne la pose pas.
      if (code[at - 1] === "[") continue;
      const before = code.slice(Math.max(0, at - 3000), at);
      const open = [...before.matchAll(/<[a-zA-Z]/g)].at(-1)?.index ?? 0;
      tags.push(before.slice(open));
    }
    return tags;
  });
}

const everything = { tier: MAX_RELEASED_TIER, inAlliance: true };

describe("les rangs des cellules filles, au Réticulum (lot 3)", () => {
  it("le repère du rang ne vise que le bouton allumé de sa recherche", () => {
    expect(MARK_SELECTORS.rankResearch).toBe(
      'button[data-testid="rank-research-go"]:not(:disabled)',
    );
  });

  it("le niveau 2 passe par la recherche, puis par le refus qui nomme l'organite à monter", () => {
    const rankTwo = TUTORIALS.find((tutorial) => tutorial.id === "RankTwo");
    expect(rankTwo?.steps).toEqual([
      { at: "researchTroops" },
      { touch: "rankResearch", via: ["openSheetAction", "rankMissing"] },
    ]);
  });

  it("un tuto de page ne prend jamais le bouton de la tête pour celui de la fiche", () => {
    expect(MARK_SELECTORS.openSheetAction).toBe('.veil [data-testid="sheet-action"]');
    for (const [id, refusal] of [
      ["RankTwo", "rankMissing"],
      ["Evolve", "missingOrganelle"],
      ["Drill", "missingOrganelle"],
    ] as const) {
      const step = TUTORIALS.find((one) => one.id === id)?.steps.find((one) => "touch" in one);
      if (step === undefined) throw new Error(id);
      const page = ["sheetAction", refusal];
      expect(
        ringTarget(step, (mark) => page.includes(mark)),
        id,
      ).toMatchObject({ mark: refusal });
      const sheet = [...page, "openSheetAction"];
      expect(
        ringTarget(step, (mark) => sheet.includes(mark)),
        id,
      ).toMatchObject({
        mark: "openSheetAction",
      });
    }
  });

  it("le refus visé est celui du bloc des niveaux, pas celui de la fiche d'un pouvoir au-dessus", () => {
    expect(MARK_SELECTORS.rankMissing).toBe('button[data-testid^="need-"]:is(.rank-research *)');
  });
});

describe("la Paroi mène à la défense : son tuto passe par sa page (ADR 0195)", () => {
  it("la Paroi, puis son bouton de niveau, déjà là ; ailleurs, l'onglet Cellule", () => {
    const defend = TUTORIALS.find((tutorial) => tutorial.id === "Defend");
    expect(defend?.steps).toEqual([
      { touch: "slotWall", via: ["cellTab"] },
      { touch: "sheetAction", via: ["slotWall", "cellTab"] },
    ]);
    expect(MARK_SELECTORS.cellTab).toBe('[data-testid="tab-cell"]');
  });

  it("un médaillon n'est visé que sur la cellule ouverte, jamais caché sous un autre onglet", () => {
    expect(MARK_SELECTORS.slotWall).toBe('.slide:not(.is-away) [data-testid="slot-wall"]');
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
            // Un bouton gravé de la goutte ou de l'océan (ADR 0090) est un <button>, le « ? »
            // d'une légende aussi (LegendButton).
            tag.startsWith("<LensGlyphButton") ||
            tag.startsWith("<MapSpot") ||
            tag.startsWith("<RoundTool") ||
            tag.startsWith("<LegendButton") ||
            tag.startsWith("<GlyphButton") ||
            tag.startsWith("<SendDock"),
        );
        const cuts = [name.indexOf("-"), name.lastIndexOf("-")];
        const byList = [name, ...cuts.map((at) => `${name.slice(0, at + 1)}\${id}`)].some(
          (written) => code.includes(`testId: \`${written}\``),
        );
        if (byList && touchable.length === 0) continue;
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
      expect(code, place).toContain("data-testid={`tab-${tab}`}");
      expect(code, place).toContain("testId: `rubric-${id}`");
    }
  });

  it("la barre des pages et celle du bord posent leur repère sur un vrai bouton", () => {
    expect(code.match(/<button[^<]*role="tab"[^<]*data-testid=\{(?:tab\.)?testId\}/g)).toHaveLength(
      2,
    );
  });

  it("sait si l'on est à un endroit", () => {
    expect(isAtPlace({ tab: "cell", rubric: null }, "cell")).toBe(true);
    expect(isAtPlace({ tab: "map", rubric: "chart" }, "map")).toBe(true);
    expect(isAtPlace({ tab: "map", rubric: "events" }, "map")).toBe(false);
    expect(isAtPlace({ tab: "map", rubric: "events" }, "events")).toBe(true);
    expect(isAtPlace({ tab: "cell", rubric: "chests" }, "cell")).toBe(false);
    expect(isAtPlace({ tab: "cell", rubric: "chests" }, "quests")).toBe(true);
  });

  it("sans alliance, pas de tuto qui passe par l'alliance ; tôt, pas d'onglet fermé", () => {
    const alone = { tier: MAX_RELEASED_TIER, inAlliance: false };
    const helpAlly = TUTORIALS.find((tutorial) => tutorial.id === "HelpAlly");
    expect(helpAlly && canTeach(helpAlly.steps, alone)).toBe(false);
    expect(helpAlly && canTeach(helpAlly.steps, everything)).toBe(true);
    expect(canReach("rivals", { tier: 0, inAlliance: false })).toBe(false);
    for (const tutorial of TUTORIALS) expect(canTeach(tutorial.steps, everything)).toBe(true);
  });

  it("l'anneau mène à l'onglet, puis à la page de sa rangée (ADR 0172)", () => {
    expect(placeSelector({ tab: "cell", rubric: "slide" }, "contest")).toBe(
      '[data-testid="tab-season"]',
    );
    expect(placeSelector({ tab: "season", rubric: "power" }, "contest")).toBe(
      '[data-testid="rubric-contest"]',
    );
    expect(placeSelector({ tab: "season", rubric: "contest" }, "ranking")).toBe(
      '[data-testid="tab-season"]',
    );
    expect(placeSelector({ tab: "alliance", rubric: "news" }, "allianceHelp")).toBe(
      '[data-testid="rubric-help"]',
    );
    expect(placeSelector({ tab: "map", rubric: "chart" }, "cell")).toBe('[data-testid="tab-cell"]');
    expect(placeSelector({ tab: "cell", rubric: "stock" }, "cell")).toBe(
      '[data-testid="tab-cell"]',
    );
  });

  it("les coffres : le Symbiosome sur la cellule, l'onglet Cellule d'ailleurs", () => {
    const onCell = placeSelector({ tab: "cell", rubric: "slide" }, "quests");
    expect(onCell).toContain('[data-testid="slot-symbiosome"]');
    expect(onCell).toContain('[data-testid="table-symbiosome"]');
    for (const here of [
      { tab: "map", rubric: "chart" },
      { tab: "cell", rubric: "stock" },
    ] as const) {
      expect(placeSelector(here, "quests")).toBe('[data-testid="tab-cell"]');
    }
  });

  it("la défense : la Paroi sur la cellule, l'onglet Cellule d'ailleurs (ADR 0287)", () => {
    const onCell = placeSelector({ tab: "cell", rubric: "slide" }, "defense");
    expect(onCell).toContain('[data-testid="slot-wall"]');
    expect(placeSelector({ tab: "stories", rubric: "reports" }, "defense")).toBe(
      '[data-testid="tab-cell"]',
    );
  });

  it.each([
    ["calendar", "season-next"],
    ["events", "events-open"],
  ] as const)("%s : le repère du haut fermé, puis son bouton", (place, link) => {
    const selector = placeSelector({ tab: "cell", rubric: "slide" }, place);
    expect(selector).toBe(
      `[data-testid="rail-events"][aria-expanded="false"], [data-testid="${link}"]`,
    );
    expect(code).toContain(`data-testid="${link}"`);
    expect(code).toContain("data-testid={`rail-${item.id}`}");
  });
});

describe("les onglets où mène un tuto (ADR 0147)", () => {
  it("chaque endroit : l'onglet même que le cadre entoure pour y mener, d'un autre onglet", () => {
    for (const place of TUTORIAL_PLACES) {
      const [tab] = tutorialTabs([{ at: place }]);
      const here = { tab: tab === "map" ? "cell" : "map", rubric: null } as const;
      if (tab === undefined) expect(["calendar", "events"]).toContain(place);
      else expect(placeSelector(here, place)).toBe(`[data-testid="tab-${tab}"]`);
    }
    expect(tutorialTabs([{ touch: "heroOpen" }])).toEqual([]);
  });

  it("le tuto du classement montre Saison, même si Récits n'a jamais été visité", () => {
    const rank = TUTORIALS.find((tutorial) => tutorial.id === "Rank");
    const open: Tab[] = ["cell", "evolve", "map", "stories", "season"];
    const need = tutorialTabs(rank?.steps ?? []);
    expect(need).toEqual(["season"]);
    expect(shownTabs(open, ["cell", "evolve", "map"], need)).toContain("season");
  });
});

describe("la carte ouverte en tableau : les tutos de la carte y gardent leur anneau", () => {
  it("une cible de la carte est aussi visée par sa ligne du tableau", () => {
    for (const kind of ["place", "prey", "deposit", "predator"] as const) {
      expect(MARK_SELECTORS[kind], kind).toContain(`data-testid="cut-row-${kind}"`);
    }
  });

  it("la légende et la remontée, absentes du tableau, passent par le retour à la carte", () => {
    for (const id of ["Ocean", "Migrate"]) {
      const steps = TUTORIALS.find((one) => one.id === id)?.steps ?? [];
      const last = steps.at(-1);
      expect(last !== undefined && "touch" in last ? last.via : [], id).toContain("cutBack");
    }
    expect(MARK_SELECTORS.cutBack).toContain('data-testid="cut-table-back"');
  });

  it("une cible hors de l'écran ne porte jamais l'anneau : il mène à « ma cellule », ou au tableau", () => {
    const via = (id: string): readonly string[] => {
      const steps = TUTORIALS.find((one) => one.id === id)?.steps ?? [];
      return steps.flatMap((step) => ("touch" in step ? (step.via ?? []) : []));
    };
    for (const kind of ["place", "prey", "deposit", "predator"] as const) {
      expect(MARK_SELECTORS[kind], kind).toContain(":not([data-away])");
    }
    for (const id of ["Expedition", "Hunt"]) expect(via(id), id).toContain("mapHome");
    for (const id of ["Deposit", "Predator"]) {
      expect(via(id), id).toEqual(expect.arrayContaining(["mapTable", "worldOpen"]));
    }
    expect(via("AutoHarvest")).toContain("cutBack");
    expect(MARK_SELECTORS.mapHome).toContain('data-testid="cut-you"');
    expect(MARK_SELECTORS.mapTable).toContain('data-testid="map-to-table"');
    expect(MARK_SELECTORS.worldOpen).toContain('data-testid="cut-legend-open"');
  });
});
