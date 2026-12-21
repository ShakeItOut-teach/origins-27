import { BALANCE, SEASON_DAYS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Arrival } from "./Arrival";

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");

const render = (lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(
    createElement(Arrival, { lang, suggested: "cobalt", onBorn: () => undefined, clock: () => 0 }),
  );

/** L'arrivée (ADR 0147) : le premier écran d'une partie neuve dit l'objectif, tout de suite. */
describe("l'arrivée, devant l'APEX", () => {
  it("dit l'objectif, montre un APEX et un seul geste : descendre", () => {
    const html = render();
    expect(html).toContain("Sortir de l’eau, devenir l’APEX");
    expect(html).toContain('src="/apex/tyrannosaur.webp"');
    expect(html.match(/<button[^>]*class="button"/gu)).toHaveLength(1);
    expect(html).toContain('data-testid="arrival-descend"');
    expect(html).not.toContain('data-testid="opening-start"');
  });

  it("le but en icônes et en chiffres, avec le « ? » qui les explique (G-60)", () => {
    const html = render();
    expect(html).toContain('data-testid="arrival-facts"');
    expect(html).toContain(`>${String(BALANCE.apex.allBuildingsLevel)}<`);
    expect(html).toContain(`>${String(SEASON_DAYS)}<`);
    expect(html).toContain('data-testid="legend-open"');
  });

  it("dit d'où l'on part, à la bonne profondeur, et parle anglais", () => {
    expect(render()).toContain("6\u202f000\u00a0m");
    expect(render("en")).toContain("Leave the water, become the APEX");
  });

  it("est une fenêtre qui garde le focus (F-12)", () => {
    expect(render()).toMatch(/role="dialog"[^>]*aria-modal="true"/u);
  });

  it("ses couleurs et ses durées viennent des jetons, et la descente se passe d'animation", () => {
    const css = disk.readFileSync(new URL("./Arrival.css", import.meta.url), "utf8");
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsl\(/iu);
    expect(css).toContain("var(--dur-descent)");
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).not.toMatch(/box-shadow|drop-shadow/u);
  });
});
