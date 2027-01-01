import { MICRO, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CellLegend } from "./CellLegend";
import { IconLegend } from "./IconLegend";
import { nextStep } from "../game/slideSteps";
import { NextStep } from "./NextStep";

const sheet = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process
  .getBuiltinModule("node:fs")
  .readFileSync(new URL("./NextStep.css", import.meta.url), "utf8");

const NOW = Date.UTC(2026, 11, 7, 9, 0);

function rich(): PlayerState {
  const base = createPlayer(7, NOW - 86_400_000, NOW);
  return {
    ...base,
    tier: 4,
    organelles: { ...base.organelles, nucleus: 4, mitochondrion: 2 },
    resources: { sugar: 90_000 * MICRO, bricks: 90_000 * MICRO, proteins: 0 },
  };
}

const seen = (markup: string): string => markup.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

describe("le prochain pas", () => {
  it("une gravure, une icône, un niveau : pas un mot à l'écran, la phrase à voix haute", () => {
    const html = renderToStaticMarkup(
      createElement(NextStep, {
        step: nextStep(rich()),
        lang: "fr",
        onOpen: () => undefined,
      }),
    );
    expect(html).toMatch(/<img[^>]*src="\/organites\/organite-[a-z]+\.webp"[^>]*alt=""/);
    expect(html).toMatch(/<button[^>]*aria-label="Prochain pas\u00A0: (Construire|Améliorer)/);
    expect(html).toMatch(/data-icon="(build|levelUp)"/);
    expect(seen(html)).not.toMatch(/[A-Za-zÀ-ÿ]{2,}/);
  });

  it("pendant une autre étape du guide : sa place reste, lui ne se voit ni ne se touche", () => {
    const html = renderToStaticMarkup(
      createElement(NextStep, {
        step: nextStep(rich()),
        lang: "fr",
        onOpen: () => undefined,
        isHidden: true,
      }),
    );
    expect(html).toMatch(/<button[^>]*class="[^"]* is-out"/);
    expect(sheet).toMatch(/\.button\.next-step\.is-out \{\s*visibility: hidden;\s*\}/);
  });

  it("rien de possible : pas de carte", () => {
    const poor = { ...rich(), resources: { sugar: 0, bricks: 0, proteins: 0 } };
    const html = renderToStaticMarkup(
      createElement(NextStep, {
        step: nextStep(poor),
        lang: "fr",
        onOpen: () => undefined,
      }),
    );
    expect(html).toBe("");
  });
});

describe("le « ? » de la Cellule", () => {
  it("fermé, il n'est qu'un bouton icône qui dit son nom ; aucune légende n'est montrée", () => {
    const html = renderToStaticMarkup(
      createElement(CellLegend, { state: rich(), lang: "fr", table: false }),
    );
    expect(html).toContain('aria-label="Ce que veulent dire les icônes"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('data-icon="help"');
    expect(html).not.toContain('data-testid="legend"');
  });
});

describe("une marque tapée dans la légende", () => {
  it("le « + » et les pastilles d'attente s'y montrent comme à l'écran, à côté de leur phrase", () => {
    const legend = {
      open: true,
      toggle: () => undefined,
      id: "l",
      button: { current: null },
      panel: { current: null },
    };
    const html = renderToStaticMarkup(
      createElement(IconLegend, {
        legend,
        label: "Légende",
        entries: [
          { id: "ready", icon: null, mark: "+", text: "Possible maintenant" },
          { id: "w", icon: null, mark: "", look: "wait-dot on-legend", text: "Symbiosome" },
          { id: "v", icon: null, mark: "2", look: "wait-badge", text: "Vacuole" },
        ],
      }),
    );
    expect(html).toContain('<span class="legend-mark">+</span>');
    expect(html).toContain('<span class="wait-dot on-legend"></span>');
    expect(html).toContain('<span class="wait-badge">2</span>');
    expect(html.match(/class="legend-icon" aria-hidden="true"/g)).toHaveLength(3);
    expect(html).not.toContain("fact-level");
  });
});
