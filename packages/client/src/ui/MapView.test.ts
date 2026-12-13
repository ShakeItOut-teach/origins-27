import { createPlayer } from "@o27/core";
import { UNLOCKS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { isOrderOpen } from "../game/unlock";
import { MapView } from "./MapView";

/** Le palier où la récolte automatique s'ouvre : celui de son ordre dans la table de déblocage. */
const AUTO_TIER = UNLOCKS.find((unlock) => unlock.orders.includes("setAutoHarvest"))?.tier ?? 0;

/** La goutte d'un joueur, au palier demandé. */
const drop = (options: { hidden?: boolean; lang?: "fr" | "en"; tier?: number } = {}): string =>
  renderToStaticMarkup(
    createElement(MapView, {
      hidden: options.hidden ?? false,
      state: { ...createPlayer(7, 0, 1000), tier: options.tier ?? 2 },
      hue: 0,
      lang: options.lang ?? "fr",
      showPrey: false,
      showWorld: false,
      showPredators: false,
      showEvents: false,
      onOrder: () => true,
      onOpenStore: () => undefined,
      onHome: () => undefined,
    }),
  );

/**
 * La feuille de la planche telle qu'elle est écrite : les tests ne chargent pas le CSS, donc on
 * la lit sur le disque (le client n'a pas les types de Node : le module est pris tel quel).
 */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const plateCss = disk.readFileSync(new URL("../theme/plate.css", import.meta.url), "utf8");

/** Les sélecteurs d'une règle qui porte la déclaration demandée. */
function selectorsWith(css: string, declaration: string): string[] {
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, "").split("}");
  const rule = rules.find((one) => one.includes(declaration)) ?? "";
  return (rule.split("{")[0] ?? "").split(",").map((one) => one.trim());
}

describe("la goutte, à la place du microscope (demande du propriétaire, 13/12/2026)", () => {
  it("porte sa légende de figure, comme la cellule : « Fig. 2. — »", () => {
    expect(drop()).toContain("Fig. 2. — Vue dans une goutte de notre environnement proche.");
    expect(drop({ lang: "en" })).toContain("Fig. 2. — Seen in a drop of our nearby waters.");
  });

  it("sa légende s'efface avec elle quand on regarde la cellule", () => {
    expect(drop({ hidden: true })).not.toContain("Fig. 2.");
  });

  it("la goutte et le microscope se posent au même endroit, de la même taille", () => {
    const placed = selectorsWith(plateCss, "margin-top: var(--lens-top)");
    expect(placed).toContain(".lens-cell:not(.is-aside)");
    expect(placed).toContain(".lens-drop");
    expect(drop()).toMatch(/<section class="lens lens-drop"/);
  });

  it("la récolte automatique s'écrit sous la goutte à son palier, pas avant (règle F-03)", () => {
    expect(AUTO_TIER).toBeGreaterThan(1);
    expect(drop({ tier: AUTO_TIER })).toMatch(/role="switch"[^>]*data-testid="auto-harvest"/);
    expect(drop({ tier: AUTO_TIER - 1 })).not.toContain('data-testid="auto-harvest"');
    expect(drop({ tier: AUTO_TIER, hidden: true })).not.toContain('data-testid="auto-harvest"');
  });
});

describe("la récolte automatique dans la goutte suit la table de déblocage (2e relecture)", () => {
  it("son bouton paraît au palier où son ordre s'ouvre, pas avant", () => {
    const opens = [...Array(30).keys()].find((tier) => isOrderOpen("setAutoHarvest", tier));
    expect(opens).toBeGreaterThan(0);
    const name = 'data-testid="auto-harvest"';
    expect(drop({ tier: (opens ?? 0) - 1 })).not.toContain(name);
    expect(drop({ tier: opens ?? 0 })).toContain(name);
  });
});
