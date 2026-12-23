import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TabBar } from "./TabBar";
import type { Tab } from "../game/tabs";

const render = (tabs: readonly Tab[], fresh: Tab | null, lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(
    createElement(TabBar, {
      lang,
      tabs,
      current: "cell",
      waiting: {},
      onPick: () => undefined,
      fresh,
    }),
  );

/** Les onglets qui apparaissent un à un (ADR 0147). */
describe("l'onglet nouveau", () => {
  it("est annoncé une fois et lu à voix haute, sans filet sur l'onglet (G-46)", () => {
    const html = render(["cell", "evolve"], "evolve");
    expect(html).toContain('data-testid="tab-new"');
    expect(html).toContain('role="status"');
    expect(html).toContain("Nouveau\u00a0: Évoluer");
    expect(html).not.toContain("is-new");
    expect(render(["cell", "evolve"], "evolve", "en")).toContain("New: Evolve");
  });

  it("vient après les onglets : sur un écran large, ils ne bougent pas quand elle s'en va", () => {
    const html = render(["cell", "evolve"], "evolve");
    expect(html.indexOf('data-testid="tab-new"')).toBeGreaterThan(
      html.indexOf('data-testid="tab-evolve"'),
    );
  });

  it("aucun onglet nouveau : pas d'annonce", () => {
    expect(render(["cell", "evolve"], null)).not.toContain("tab-new");
  });
});
