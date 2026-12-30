import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MICRO } from "@o27/core";
import type { ChestLoot } from "../game/chestLoot";
import { declared } from "../game/sheetRules";
import type { Lang } from "../game/text";
import { readSheet } from "../game/tokenSheet.fixture";
import { ChestHaul } from "./ChestHaul";
import { StageHead } from "./StageHead";
import { propsOf } from "./heldHooks.fixture";

const held = { open: true };

vi.mock("../game/useLegend", () => ({
  useLegend: () => ({
    open: held.open,
    toggle: () => undefined,
    id: "legende",
    button: { current: null },
    panel: { current: null },
  }),
}));

const FULL: ChestLoot = {
  sugar: 480 * MICRO,
  bricks: 240 * MICRO,
  proteins: 36 * MICRO,
  energy: 9,
  boosts: 3,
};

const props = (loot: ChestLoot, lang: Lang = "fr") => ({
  loot,
  lang,
  titleId: "titre",
  close: { label: "Fermer", onClose: () => undefined },
  list: { current: null },
  main: { current: null },
});

function haul(loot: ChestLoot, open = false, lang: Lang = "fr"): string {
  held.open = open;
  return renderToStaticMarkup(createElement(ChestHaul, props(loot, lang)));
}

describe("le bilan de plusieurs coffres de ressources (ADR 0185)", () => {
  it("les gains additionnés, un « ? », la croix, et « Continuer » seul", () => {
    const html = haul(FULL);
    const seen = html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
    expect(seen.trim()).toBe("Bilan +480 +240 +36 +4,5 +3 Continuer");
    expect(html).toContain('<h2 id="titre" class="hero-caps">');
    expect(html).toContain('data-testid="legend-open"');
    expect(html).toContain('data-testid="glyph-close"');
    expect(html.match(/class="button"/g)).toHaveLength(1);
    expect(haul(FULL, false, "en")).toMatch(/Summary.*Continue/);
  });

  it("les ressources et l'énergie s'envolent, l'accélérateur reste", () => {
    const flying = [...haul(FULL).matchAll(/data-flight="(\w+)"/g)].map(([, kind]) => kind);
    expect(flying).toEqual(["sugar", "bricks", "proteins", "energy"]);
  });

  it.each([
    ["tout", FULL],
    ["tout, et des coffres de héros", { ...FULL, heroChests: 8 }],
    ["du sucre seul", { ...FULL, bricks: 0, proteins: 0, energy: 0, boosts: 0 }],
  ])("le « ? » nomme chaque icône montrée, et aucune autre : %s (G-60)", (_, loot) => {
    const foot = haul(loot).split('data-testid="summary-gains"')[1] ?? "";
    const shown = [...foot.matchAll(/data-icon="(\w+)"/g)].map(([, icon]) => icon);
    const named = [...haul(loot, true).matchAll(/data-legend="(\w+)"/g)].map(([, icon]) => icon);
    expect(shown.length).toBeGreaterThan(0);
    expect(named).toEqual(shown);
  });

  it("légende fermée, rien n'est calculé pour elle (F-16)", () => {
    const entries = (open: boolean) => {
      held.open = open;
      return propsOf(ChestHaul(props(FULL)), StageHead)?.entries;
    };
    expect(entries(false)).toEqual([]);
    expect(entries(true)).toHaveLength(5);
  });

  it("les textes de la légende sont à gauche, près de leur icône, comme au bilan des héros", () => {
    const css = readSheet("../ui/StageHead.css");
    expect(declared(css, ".stage-head .legend", "text-align")).toBe("left");
  });

  it("la croix rejoint la tête du bilan : celle du champignon seule tient au coin de l'écran", () => {
    const css = readSheet("../ui/ChestOverlay.css");
    expect(declared(css, ".chest-stage > .glyph-close", "position")).toBe("fixed");
    expect(declared(css, ".chest-veil.is-summary", "background")).toBe("var(--night)");
  });
});
