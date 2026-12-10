import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WorldButtons } from "./WorldButtons";

const html = (events: number | null, lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(
    createElement(WorldButtons, {
      lang,
      events,
      onBack: () => undefined,
      onRise: () => undefined,
      onEvents: () => undefined,
    }),
  );

describe("les boutons gravés de l'océan (ADR 0090)", () => {
  it("la goutte et « Remonter » : des icônes, leur nom dit aux lecteurs d'écran", () => {
    const markup = html(null);
    expect(markup).toContain('aria-label="Vue proche"');
    expect(markup).toContain('aria-label="Remonter"');
    expect(markup.replace(/<[^>]*>/g, "")).toBe("");
  });

  it("les événements : absents avant leur palier, sinon leur nombre au coin et dit en entier", () => {
    expect(html(null)).not.toContain('data-testid="events-open"');
    const markup = html(17);
    expect(markup).toContain('aria-label="Événements · 17"');
    expect(markup).toMatch(/data-testid="events-open-mark">17</);
    expect(html(3, "en")).toContain('aria-label="Events · 3"');
  });
});
