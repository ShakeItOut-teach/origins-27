import { MICRO, applyOrder, createPlayer, orderTier, BOOST_MS } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { OrganelleId, TroopId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { queuedHereFact, queuedLevels } from "../game/cellFacts";
import type * as LazyPart from "../game/lazyPart";
import type { PartState } from "../game/lazyPart";
import { levelView } from "../game/levelButton";
import { sheetLegend } from "../game/sheetLegend";
import { BoostTools } from "./BoostTools";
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
  durationMs: 24 * MINUTE,
  helped: false,
};

const BOOSTS_OPEN = { tier: orderTier("useBoost") };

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

  it("l'accélérateur ne se montre que s'il en reste en réserve", () => {
    const tools = (boosts: number): string =>
      renderToStaticMarkup(
        createElement(BoostTools, {
          state: player({ ...BOOSTS_OPEN, construction: building, boostMs: boosts * BOOST_MS }),
          target: "construction",
          lang: "fr",
          onOrder: () => undefined,
        }),
      );
    expect(tools(0)).not.toContain("boost-construction");
    expect(tools(1)).toContain("boost-construction");
  });

  it("l'accélérateur : son verbe, puis l'icône et le nombre en réserve, dits ensemble", () => {
    const html = renderToStaticMarkup(
      createElement(BoostTools, {
        state: player({ ...BOOSTS_OPEN, construction: building, boostMs: 3 * BOOST_MS }),
        target: "construction",
        lang: "fr",
        onOrder: () => undefined,
      }),
    );
    expect(html).toContain('aria-label="Finir, 3 en réserve"');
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
      ...{ state, picked: null, drawn: "hunter", short: false },
      lang: "fr",
      legend: heldLegend(true),
    }),
  );

const built = (): PlayerState => player({ organelles: { ...player().organelles, nursery: 2 } });

const head = (state: PlayerState, id: OrganelleId, open = false): string =>
  renderToStaticMarkup(
    createElement(SheetHead, {
      ...{ state, id, view: levelView(state, id), lang: "fr", legend: heldLegend(open) },
      onAct: () => undefined,
      onClose: () => undefined,
    }),
  );

describe("le « ? » de la fiche", () => {
  it("au Centrosome, pas de « ? » tant que son panneau n'est pas arrivé", () => {
    for (const part of [{ status: "waiting" }, { status: "failed", tries: 1 }] as const) {
      troops.part = part;
      expect(head(built(), "nursery"), part.status).not.toContain("legend-open");
      expect(head(player(), "vacuole"), part.status).toContain("legend-open");
    }
    troops.part = { status: "ready", value: () => null };
    expect(head(built(), "nursery").match(/data-testid="legend-open"/g)).toHaveLength(1);
  });

  it("ouvert, le « ? », puis la croix, puis la légende", () => {
    const html = head(player(), "vacuole", true);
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
      construction: {
        organelle: "nursery",
        toLevel: 3,
        endsAt: NOW + 24 * MINUTE,
        durationMs: 24 * MINUTE,
        helped: false,
      },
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
    expect([times(alone, "time"), times(alone, "queue")]).toEqual([1, 1]);
    const full: PlayerState = {
      ...born(born(alone, "swift"), "hunter"),
      buildQueue: [{ organelle: "nursery", toLevel: 4, paid: { sugar: 0, bricks: 0 } }],
    };
    expect(queuedLevels(full, "nursery")).not.toEqual([]);
    expect([times(full, "time"), times(full, "queue")]).toEqual([1, 1]);
    expect(helpOf(full)).toContain("En file\u00A0: le chantier attend son tour");
  });

  it("nomme le niveau, le chantier, l'accélérateur et le prix, une fois chacun", () => {
    const base = player();
    const organelles = { ...base.organelles, nucleus: 9 };
    const state = player({
      ...{ ...BOOSTS_OPEN, organelles },
      ...{ construction: building, boostMs: 2 * BOOST_MS },
    });
    const ids = sheetLegend(state, "mitochondrion", "fr").map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ["levelUp", "time", "clock", "boost", "queue", "sugar", "level"]) {
      expect(ids).toContain(id);
    }
  });

  it("nomme la coche au plus haut niveau, le cadenas quand un chemin remplace le prix", () => {
    const base = player();
    const closed = { ...base, organelles: { ...base.organelles, mitochondrion: 4 } };
    expect(sheetLegend(closed, "mitochondrion", "fr").map(({ id }) => id)).toEqual([
      "levelUp",
      "lock",
      "level",
    ]);
    const top = BALANCE.higherRanks.maxLevel;
    const full = { ...base, organelles: { ...base.organelles, nucleus: top, mitochondrion: top } };
    const named = sheetLegend(full, "mitochondrion", "fr");
    expect(named.map(({ id }) => id)).toEqual(["done", "level"]);
    expect(named[0]?.text).toBe("Niveau maximum");
  });

  it("ne nomme pas le chronomètre quand rien ne dit l'attente", () => {
    const base = player();
    const named = (state: PlayerState) =>
      sheetLegend(state, "mitochondrion", "fr").map(({ id }) => id);
    const never = { ...base, organelles: { ...base.organelles, ribosome: 0, mitochondrion: 0 } };
    const poor = { ...never, resources: { sugar: 0, bricks: 0, proteins: 0 } };
    const { step } = levelView(poor, "mitochondrion");
    expect(step).toMatchObject({ kind: "offer", waitMs: null, blocked: true });
    expect(named(poor)).not.toContain("time");
    expect(named(never)).toContain("time");
  });

  it("rien à nommer, pas de « ? » ; au Centrosome bâti, un seul « ? », celui de son aide", () => {
    expect(head(player(), "vacuole")).toContain('data-testid="legend-open"');
    expect(head(player({ tier: 1 }), "mitochondrion")).not.toContain('data-testid="legend-open"');
    const nursery = built();
    const [others, army] = [head(player(), "mitochondrion"), head(nursery, "nursery")];
    const place =
      /<div><h2>[^<]*<\/h2><span[^>]*data-testid="sheet-level"[^>]*>[^<]*<\/span><button[^>]*data-testid="legend-open"/;
    expect(others).toMatch(place);
    expect(army).toMatch(place);
    expect(army.match(/data-testid="legend-open"/g)).toHaveLength(1);
    expect(head(player(), "vacuole", true)).toContain('data-testid="sheet-legend"');
    expect(head(nursery, "nursery", true)).not.toContain('data-testid="sheet-legend"');
    // L'unique « ? » du Centrosome nomme aussi la partie organite : niveau, chantier, file, prix.
    const busy: PlayerState = {
      ...{ ...nursery, ...BOOSTS_OPEN },
      construction: {
        organelle: "nursery",
        toLevel: 3,
        endsAt: NOW + 24 * MINUTE,
        durationMs: 24 * MINUTE,
        helped: false,
      },
      boostMs: 2 * BOOST_MS,
    };
    const help = helpOf(busy);
    for (const id of ["level", "levelUp", "clock", "boost"]) {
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
        ...{ state: player(), id: "mitochondrion", lang: "fr" },
        view: levelView(player(), "mitochondrion"),
        legend: heldLegend(false),
        onAct: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(html).toContain('aria-label="À propos de cet organite"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('data-testid="legend"');
  });
});
