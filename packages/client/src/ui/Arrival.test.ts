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

  it("dit l'enjeu en trois paragraphes, le mot « LE » appuyé, et parle anglais", () => {
    const html = render();
    expect(html.match(/<p class="arrival-pitch-line">/gu)).toHaveLength(3);
    expect(html).toContain(
      'Cinq cents joueurs qui ne veulent qu’une chose\u00a0: être <strong class="arrival-pitch-strong">LE</strong> plus fort.',
    );
    expect(html).toContain("le plus puissant APEX que la Terre ait connu.");
    expect(html).toContain("votre réussite ne dépend pas de votre porte-monnaie.");
    expect(html).not.toContain("*");
    expect(html).not.toContain("naissez");
    const english = render("en");
    expect(english).toContain("Leave the water, become the APEX");
    expect(english).toContain('to be <strong class="arrival-pitch-strong">THE</strong> strongest.');
  });

  it("son seul bouton dit « C’est parti », et « Let’s go » en anglais", () => {
    const label = (html: string) => /data-testid="arrival-descend"[^>]*>([^<]*)</u.exec(html)?.[1];
    expect(label(render())).toBe("C’est parti");
    expect(label(render("en"))).toBe("Let’s go");
  });

  it("annonce cinq cents joueurs, le nombre de places du monde", () => {
    expect(BALANCE.world.organisms).toBe(500);
    expect(render()).toContain("Cinq cents joueurs");
    expect(render("en")).toContain("Five hundred players");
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
