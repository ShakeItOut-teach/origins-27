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
      onAutoHarvest: () => undefined,
      onWorld: () => undefined,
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

describe("les boutons gravés de la goutte (ADR 0090)", () => {
  it("la récolte auto en marche : bouton enfoncé, coche au coin, son état dit en entier", () => {
    const on = html(true);
    expect(on).toContain('aria-label="Récolte auto : oui"');
    expect(on).toContain('aria-pressed="true"');
    expect(on).toMatch(/data-testid="auto-harvest-mark">✓</);
    expect(html(true, "en")).toContain('aria-label="Auto harvest: on"');
  });

  it("à l'arrêt : ni enfoncé ni coche ; avant son palier, pas de bouton du tout", () => {
    const off = html(false);
    expect(off).toContain('aria-label="Récolte auto : non"');
    expect(off).not.toContain("auto-harvest-mark");
    expect(off).toContain('aria-pressed="false"');
    expect(html(null)).not.toContain('data-testid="auto-harvest"');
    expect(html(null)).toContain('aria-label="Voir l’océan"');
    expect(html(null, "fr", false)).toBe("");
  });

  it("les deux boutons sont des icônes gravées, sans rien d'écrit hors de la coche", () => {
    const markup = html(true);
    expect(markup.match(/<svg/g)).toHaveLength(2);
    expect(markup.replace(/<[^>]*>/g, "")).toBe("✓");
  });

  it("la goutte ne dépasse jamais sa page : le calendrier ne la cache plus", () => {
    const lens = /\n\.lens \{[^}]*\n\s+width:\s*([^;]+);/.exec(appCss)?.[1] ?? "";
    expect(lens).toMatch(/^min\(.*\b100%\)$/);
  });
});
