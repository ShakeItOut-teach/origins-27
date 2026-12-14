import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DropButtons } from "./DropButtons";

const html = (autoHarvest: boolean | null, lang: "fr" | "en" = "fr", showWorld = true): string =>
  renderToStaticMarkup(
    createElement(DropButtons, {
      lang,
      autoHarvest,
      showWorld,
      onOrder: () => true,
      setFar: () => undefined,
    }),
  );

/**
 * La feuille de la goutte telle qu'elle est écrite : les tests ne chargent pas le CSS, donc on la
 * lit sur le disque (le client n'a pas les types de Node : le module est pris tel quel).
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
const appCss = disk.readFileSync(new URL("../theme/app.css", import.meta.url), "utf8");

describe("les boutons gravés de la goutte (ADR 0090, ADR 0101)", () => {
  it("la récolte auto en marche : bouton à l'encre, son état dit par aria-pressed (G-07)", () => {
    const on = html(true);
    expect(on).toContain('aria-label="Récolte automatique"');
    expect(on).toContain('aria-pressed="true"');
    expect(on).toMatch(/class="lens-pill lens-glyph is-on/);
    expect(on).not.toContain("auto-harvest-mark");
    expect(html(true, "en")).toContain('aria-label="Automatic harvest"');
  });

  it("à l'arrêt : ni allumé ni coche ; avant son palier, pas de bouton du tout", () => {
    const off = html(false);
    expect(off).toContain('aria-label="Récolte automatique"');
    expect(off).not.toContain("auto-harvest-mark");
    expect(off).toContain('aria-pressed="false"');
    expect(html(null)).not.toContain('data-testid="auto-harvest"');
    expect(html(null)).toContain('aria-label="Voir l’océan"');
    expect(html(null, "fr", false)).toBe("");
  });

  it("les deux boutons sont des icônes gravées, sans rien d'écrit, sans coche (G-03)", () => {
    const markup = html(true);
    expect(markup.match(/<svg/g)).toHaveLength(2);
    expect(markup.replace(/<[^>]*>/g, "")).toBe("");
  });

  it("la récolte auto se range sous l'océan ; sans océan, elle prend sa place en haut", () => {
    expect(html(true)).toMatch(/class="[^"]*lens-pill-right drop-buttons-auto[^"]*"/);
    expect(html(true, "fr", false)).not.toContain("drop-buttons-auto");
    expect(html(true, "fr", false)).toContain('data-testid="auto-harvest"');
  });

  it("la goutte ne dépasse jamais sa page : la règle de largeur de toutes les planches", () => {
    const lens = /\n\.lens \{[^}]*\n\s+width:\s*([^;]+);/.exec(appCss)?.[1] ?? "";
    expect(lens).toMatch(/^min\(.*\b100%\)$/);
  });
});
