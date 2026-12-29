import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { declared } from "../game/sheetRules";
import { readSheet, readTokens } from "../game/tokenSheet.fixture";
import { BuildQueue } from "./BuildQueue";
import { NextStep } from "./NextStep";

const paid = { sugar: 0, bricks: 0 };
const queued = (): PlayerState => ({
  ...createPlayer(7, 0, 1000),
  tier: 4,
  buildQueue: [
    { organelle: "vacuole", toLevel: 7, paid },
    { organelle: "mitochondrion", toLevel: 5, paid },
  ],
});

const shown = (state: PlayerState, lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(createElement(BuildQueue, { state, lang, onOrder: () => true }));

const seen = (markup: string): string => markup.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

const TOKENS = readTokens();
const sheet = (name: string): string => readSheet(`../ui/${name}`);

describe("la file des chantiers, une rangée sous la lame (ADR 0179)", () => {
  it("n'existe pas quand rien n'attend", () => {
    expect(shown(createPlayer(7, 0, 1000))).toBe("");
  });

  it("paraît seule, en icône, quand un chantier avance et que rien n'attend, et le dit à voix haute", () => {
    const running: PlayerState = {
      ...queued(),
      buildQueue: [],
      construction: {
        organelle: "vacuole",
        toLevel: 7,
        endsAt: 5000,
        durationMs: 5000,
        helped: false,
      },
    };
    const html = shown(running);
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).not.toContain("<img");
    expect(html).toContain('data-icon="queue"');
    expect(html).toContain(
      'aria-label="File des chantiers\u00A0: rien n’attend après le chantier en cours"',
    );
    expect(shown(running, "en")).toContain(
      'aria-label="Worksite queue: nothing waits after the current worksite"',
    );
    expect(declared(sheet("BuildQueue.css"), ".build-queue", "min-width")).toBe("var(--touch)");
  });

  it("un seul bouton : une gravure et son niveau visé par chantier, dans l'ordre, sans un mot", () => {
    const html = shown(queued());
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).toContain('aria-haspopup="dialog"');
    expect([...html.matchAll(/<img[^>]*organite-([a-z]+)\.webp/g)].map((one) => one[1])).toEqual([
      "vacuole",
      "mitochondrion",
    ]);
    expect(seen(html).trim()).toBe("7 5");
  });

  it("il dit la file et chaque chantier à voix haute, en français et en anglais", () => {
    expect(shown(queued())).toContain(
      'aria-label="File des chantiers\u00A0: Vacuole, vers le niveau 7 et Mitochondrie, vers le niveau 5"',
    );
    expect(shown(queued(), "en")).toContain(
      'aria-label="Worksite queue: Vacuole, to level 7, Mitochondrion, to level 5"',
    );
  });

  it("les deux boutons de la rangée portent la classe de leur sorte et répondent à l'appui et au survol (G-10, G-12)", () => {
    const step = renderToStaticMarkup(
      createElement(NextStep, {
        step: { id: "vacuole", toLevel: 3, build: false },
        lang: "fr",
        onOpen: () => undefined,
      }),
    );
    const classes = (html: string): string[] =>
      /<button[^>]*class="([^"]*)"/.exec(html)?.[1]?.split(" ") ?? [];
    expect(classes(shown(queued()))).toEqual(expect.arrayContaining(["glyph-button"]));
    expect(classes(step)).toEqual(expect.arrayContaining(["button", "button-quiet"]));
    const hover = (name: string, selector: string): string | null =>
      declared(sheet(name), `${selector}:hover`, "background");
    expect(hover("BuildQueue.css", ".build-queue")).toBe("var(--raised)");
    expect(hover("NextStep.css", ".button.next-step")).toBe("var(--raised)");
    for (const side of ["min-width", "min-height"])
      expect(declared(sheet("NextStep.css"), ".button.next-step", side), side).toBe("0");
  });

  it("fermée au départ : la fiche n'est pas là", () => {
    expect(shown(queued())).not.toContain('data-testid="build-queue"');
  });

  it("aucune hauteur à elle : elle prend celle de la rangée, donc rien ne pousse la lame", () => {
    expect(declared(sheet("BuildQueue.css"), ".build-queue", "height")).toBe("100%");
    expect(declared(sheet("BuildQueue.css"), ".build-queue-round", "height")).toBe("100%");
  });

  it("sur un petit écran, une icône qui se tait quitte aussi la légende du « ? » (G-60)", () => {
    const together = (name: string, icon: string, line: string): void => {
      const quiet = /([^{}]+)\{\s*display: none;/.exec(sheet(name))?.[1] ?? "";
      expect(quiet, name).toContain(icon);
      expect(quiet, name).toContain(`[data-legend="${line}"]`);
    };
    together("BuildQueue.css", ".build-queue:has(> :nth-child(5)) > .line-icon", "queue");
    together("NextStep.css", ".next-step .fact:has(.fact-level) .line-icon", "levelUp");
  });

  it("la ligne de la file ne se tait que dans le « ? » de la page, pas dans celui de sa fiche (G-60)", () => {
    const quiet = /([^{}]+)\{\s*display: none;/.exec(sheet("BuildQueue.css"))?.[1] ?? "";
    expect(quiet.replace(/\s+/g, " ")).toContain('.cell-foot [data-legend="queue"]');
  });

  it("quatre chantiers et le prochain pas, au niveau à deux chiffres, tiennent dans la rangée dès 375 px (F-10)", () => {
    const px = (value: string | null): number => {
      const token = /^var\((--[\w-]+)\)$/.exec(value ?? "")?.[1];
      return Number.parseFloat(token === undefined ? (value ?? "") : TOKENS.value(token));
    };
    const queue = sheet("BuildQueue.css");
    const quietUnder = Number(/max-width: (\d+)px/.exec(queue)?.[1]);
    const height = px(declared(sheet("CellStage.css"), ".cell-more", "height"));
    const gap = px(declared(queue, ".build-queue", "gap"));
    const spill = TOKENS.seconds("--space-1");
    const level =
      2 * 0.6 * px(declared(sheet("FactLevel.css"), ".fact-level", "font-size")) +
      2 * px(declared(sheet("FactLevel.css"), ".fact-level", "padding")?.split(" ")[1] ?? null) +
      2;
    const step = declared(sheet("NextStep.css"), ".button.next-step", "padding")?.split(" ") ?? [];
    const nextStep =
      px(step[3] ?? null) +
      px(declared(sheet("NextStep.css"), ".next-step-figure", "width")) +
      px(declared(sheet("NextStep.css"), ".button.next-step", "gap")) +
      20 +
      px(declared(sheet("Facts.css"), ".fact-part", "gap")) +
      level +
      px(step[1] ?? null);
    for (const width of [375, 380, 390, 393, 400, 411, 412, 430]) {
      const icon = width > quietUnder ? 24 + gap : 0;
      const row = icon + 4 * height + 3 * gap + spill + nextStep;
      expect(row, String(width)).toBeLessThanOrEqual(width - 2 * TOKENS.seconds("--space-4"));
    }
  });
});
