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
      current: "heroes",
      waiting: {},
      onPick: () => undefined,
      fresh,
    }),
  );

/** Les onglets qui apparaissent un à un (ADR 0147). */
describe("l'onglet nouveau", () => {
  it("est annoncé une fois, en lumière, et lu à voix haute", () => {
    const html = render(["cell", "heroes"], "cell");
    expect(html).toContain('data-testid="tab-new"');
    expect(html).toContain('role="status"');
    expect(html).toContain("Nouveau\u00a0: Cellule");
    expect(html).toMatch(/class="tabbar-tab is-new"/u);
    expect(render(["cell", "heroes"], "cell", "en")).toContain("New: Cell");
  });

  it("aucun onglet nouveau : ni annonce, ni lumière", () => {
    const html = render(["cell", "heroes"], null);
    expect(html).not.toContain("tab-new");
    expect(html).not.toContain("is-new");
  });
});
