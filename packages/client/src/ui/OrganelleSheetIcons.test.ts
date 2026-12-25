import { MICRO, applyOrder, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { OrganelleId, TroopId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { queuedHereFact, queuedLevels } from "../game/cellFacts";
import type * as LazyPart from "../game/lazyPart";
import type { PartState } from "../game/lazyPart";
import { sheetHasLegend, sheetLegend } from "../game/sheetLegend";
import type { SheetShown } from "../game/sheetLegend";
import { BuildingNote } from "./BuildingNote";
import { CentrosomeHelp } from "./CentrosomeHelp";
import { CostLine } from "./CostLine";
import { heldLegend } from "./legend.fixture";
import { LineFact } from "./LineFact";
import { SheetHead } from "./SheetHead";
import { SheetLevel } from "./SheetLevel";
import type * as SlideParts from "./SlideParts";

vi.mock("./SlideParts", async (original) => ({
  ...(await original<typeof SlideParts>()),
  ...(await import("./SheetLegend")),
}));

const troops = vi.hoisted((): { part: PartState<() => null> } => ({ part: { status: "waiting" } }));
vi.mock("../game/lazyPart", async (original) => ({
  ...(await original<typeof LazyPart>()),
  createPart: () => ({
    read: () => troops.part,
    subscribe: () => () => undefined,
    start: () => Promise.resolve(),
  }),
}));

beforeEach(() => {
  troops.part = { status: "ready", value: () => null };
});

const NOW = Date.UTC(2026, 11, 7, 9, 0);
const MINUTE = 60_000;

function player(more: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, NOW - 86_400_000, NOW);
  return {
    ...base,
    tier: 4,
    organelles: { ...base.organelles, nucleus: 4, mitochondrion: 3 },
    resources: { sugar: 90_000 * MICRO, bricks: 90_000 * MICRO, proteins: 0 },
    ...more,
  };
}

const building = {
  organelle: "mitochondrion" as const,
  toLevel: 4,
  endsAt: NOW + 24 * MINUTE,
  helped: false,
};

/** Le texte vu à l'écran, balises retirées. */
const seen = (markup: string): string => markup.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

describe("la fiche d'un organite en icônes (G-60)", () => {
  it("le niveau : une pilule, le chiffre seul ; « Niveau 5 » à voix haute", () => {
    const html = renderToStaticMarkup(createElement(SheetLevel, { lang: "fr", level: 5 }));
    expect(html).toContain('aria-label="Niveau 5"');
    expect(seen(html).trim()).toBe("5");
    expect(renderToStaticMarkup(createElement(SheetLevel, { lang: "en", level: 5 }))).toContain(
      'aria-label="Level 5"',
    );
  });

  it("le chantier en cours : le marteau, le temps qui reste, l'heure de fin ; pas un mot", () => {
    const html = renderToStaticMarkup(
      createElement(BuildingNote, {
        state: player({ construction: building, boosts: 0 }),
        lang: "fr",
        building,
        onOrder: () => undefined,
      }),
    );
    expect(html).toContain('data-icon="build"');
    expect(html).toContain('data-icon="time"');
    expect(html).toContain('data-icon="clock"');
    expect(html).toContain('aria-label="Chantier en cours, encore 24 min"');
    expect(html).toMatch(/aria-label="Fin vers \d\d:\d\d"/);
    const text = seen(html.replace(/<button[\s\S]*<\/button>/, ""));
    expect(text).not.toMatch(/[A-Za-zÀ-ÿ]{4,}/);
    expect(html).not.toContain("boost-construction");
  });

  it("l'accélérateur : son verbe, puis l'icône et le nombre en réserve, dits ensemble", () => {
    const html = renderToStaticMarkup(
      createElement(BuildingNote, {
        state: player({ construction: building, boosts: 3 }),
        lang: "fr",
        building,
        onOrder: () => undefined,
      }),
    );
    expect(html).toMatch(/aria-label="Accélérer de [^"]+, 3 en réserve"/);
    expect(html).toMatch(/data-icon="boost"[\s\S]*<\/svg>3</);
  });

  it("la file : son icône, puis chaque niveau en pilule ; la liste dite à la façon de la langue", () => {
    const fact = queuedHereFact("fr", [5, 6]);
    expect(fact.label).toBe("En file\u00A0: niveau 5 et 6.");
    const html = renderToStaticMarkup(createElement(LineFact, { fact }));
    expect(html).toContain('data-icon="queue"');
    expect(html.match(/class="fact-level"/g)).toHaveLength(2);
    expect(queuedHereFact("en", [5]).label).toMatch(/5/);
  });

  it("le prix : chaque ressource dit son nom et son chiffre ; la durée derrière le chronomètre", () => {
    const html = renderToStaticMarkup(
      createElement(CostLine, {
        state: player(),
        cost: { sugar: 1200 * MICRO, bricks: 300 * MICRO, proteins: 0 },
        lang: "fr",
        durationMs: 2 * MINUTE,
        paidOnly: true,
      }),
    );
    expect(html).toMatch(/aria-label="ATP\s:\s1\s200"/u);
    expect(html).toMatch(/aria-label="Lipides\s:\s300"/u);
    expect(html).toMatch(/aria-label="Durée\s:\s2 min"/u);
    expect(html).toContain('data-icon="time"');
  });
});

const helpOf = (state: PlayerState): string =>
  renderToStaticMarkup(
    createElement(CentrosomeHelp, {
      ...{ state, picked: null, old: [], hunger: null },
      lang: "fr",
      legend: heldLegend(true),
    }),
  );

const all = { level: true, offer: true, capped: false };

const built = (): PlayerState => player({ organelles: { ...player().organelles, nursery: 2 } });

const head = (state: PlayerState, id: OrganelleId, shown: SheetShown, open = false): string =>
  renderToStaticMarkup(
    createElement(SheetHead, {
      ...{ state, id, shown, lang: "fr", legend: heldLegend(open) },
      onClose: () => undefined,
    }),
  );

describe("le « ? » de la fiche", () => {
  it("au Centrosome, pas de « ? » tant que son panneau n'est pas arrivé", () => {
    for (const part of [{ status: "waiting" }, { status: "failed", tries: 1 }] as const) {
      troops.part = part;
      expect(head(built(), "nursery", all), part.status).not.toContain("legend-open");
      expect(head(player(), "vacuole", all), part.status).toContain("legend-open");
    }
    troops.part = { status: "ready", value: () => null };
    expect(head(built(), "nursery", all).match(/data-testid="legend-open"/g)).toHaveLength(1);
  });

  it("ouvert, le « ? », puis la croix, puis la légende", () => {
    const html = head(player(), "vacuole", all, true);
    const [help, close, legend] = ["legend-open", "glyph-close", "sheet-legend"].map((name) =>
      html.indexOf(`data-testid="${name}"`),
    );
    expect(help).toBeGreaterThan(0);
    expect(close).toBeGreaterThan(help ?? NaN);
    expect(legend).toBeGreaterThan(close ?? NaN);
  });

  it("pendant une naissance, l'aide du Centrosome nomme la montre et la file une seule fois", () => {
    const amount = 100_000 * MICRO;
    const base = player();
    const rich: PlayerState = {
      ...base,
      ...{ tier: 8, troopRank: 2 },
      organelles: { ...base.organelles, nursery: 2 },
      resources: { sugar: amount, bricks: amount, proteins: amount },
      construction: { organelle: "nursery", toLevel: 3, endsAt: NOW + 24 * MINUTE, helped: false },
    };
    const born = (from: PlayerState, troop: TroopId): PlayerState => {
      const step = applyOrder(from, { type: "trainTroop", troop, count: 2 }, from.now);
      if (!step.ok) throw new Error(step.error);
      return step.state;
    };
    const times = (state: PlayerState, icon: string): number => {
      const signs = helpOf(state).split('data-testid="centro-help"')[1] ?? "";
      return signs.split(`data-icon="${icon}"`).length - 1;
    };
    const alone = born(rich, "hunter");
    expect([times(alone, "time"), times(alone, "queue")]).toEqual([1, 0]);
    const full: PlayerState = {
      ...born(born(alone, "swift"), "hunter"),
      buildQueue: [{ organelle: "nursery", toLevel: 4, paid: { sugar: 0, bricks: 0 } }],
    };
    expect(queuedLevels(full, "nursery")).not.toEqual([]);
    expect([times(full, "time"), times(full, "queue")]).toEqual([1, 1]);
    expect(helpOf(full)).toContain("En file\u00A0: ce qui attend son tour.");
  });

  it("nomme le niveau, le chantier, l'accélérateur et le prix, une fois chacun", () => {
    const state = player({ construction: building, boosts: 2 });
    const ids = sheetLegend(state, "mitochondrion", "fr", {
      level: true,
      offer: true,
      capped: false,
    }).map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ["build", "time", "clock", "boost", "sugar", "level"]) {
      expect(ids).toContain(id);
    }
    expect(ids).not.toContain("queue");
  });

  it("et aucune autre : sans chantier ni bouton, rien que le niveau", () => {
    const ids = sheetLegend(player(), "mitochondrion", "fr", {
      level: true,
      offer: false,
      capped: false,
    }).map((entry) => entry.id);
    expect(ids).toEqual(["level"]);
  });

  it("rien à nommer, pas de « ? » ; au Centrosome bâti, un seul « ? », celui de son aide", () => {
    const none = { level: false, offer: false, capped: false };
    expect(sheetHasLegend(player(), "vacuole", none)).toBe(false);
    expect(sheetHasLegend(player(), "vacuole", { ...none, offer: true })).toBe(true);
    expect(sheetHasLegend(player(), "vacuole", { ...none, offer: true, capped: true })).toBe(false);
    expect(head(player(), "vacuole", all)).toContain('data-testid="legend-open"');
    expect(head(player(), "vacuole", none)).not.toContain('data-testid="legend-open"');
    const nursery = built();
    const [others, army] = [head(player(), "vacuole", all), head(nursery, "nursery", all)];
    const place =
      /<div><h2>[^<]*<\/h2><span[^>]*data-testid="sheet-level"[^>]*>[^<]*<\/span><button[^>]*data-testid="legend-open"/;
    expect(others).toMatch(place);
    expect(army).toMatch(place);
    expect(army.match(/data-testid="legend-open"/g)).toHaveLength(1);
    expect(head(player(), "vacuole", all, true)).toContain('data-testid="sheet-legend"');
    expect(head(nursery, "nursery", all, true)).not.toContain('data-testid="sheet-legend"');
    // L'unique « ? » du Centrosome nomme aussi la partie organite : niveau, chantier, file, prix.
    const busy: PlayerState = {
      ...nursery,
      construction: { organelle: "nursery", toLevel: 3, endsAt: NOW + 24 * MINUTE, helped: false },
      boosts: 2,
    };
    const help = helpOf(busy);
    for (const id of ["level", "build", "clock", "boost"]) {
      expect(help).toContain(`data-testid="centro-help-sheet-${id}"`);
    }
    expect(help).toMatch(/data-testid="centro-help-birth"[^]*?data-icon="time"/);
    expect(help).not.toContain('data-testid="centro-help-sheet-time"');
    // Le signe de l'ATP est déjà nommé par l'aide de l'armée (le prix d'une cellule fille).
    expect(help).not.toContain('data-testid="centro-help-sheet-sugar"');
  });

  it("fermé, il n'est qu'un bouton icône qui dit son nom", () => {
    const html = renderToStaticMarkup(
      createElement(SheetHead, {
        state: player(),
        id: "mitochondrion",
        lang: "fr",
        shown: { level: true, offer: true, capped: false },
        legend: heldLegend(false),
        onClose: () => undefined,
      }),
    );
    expect(html).toContain('aria-label="À propos de cet organite"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('data-testid="legend"');
  });
});
