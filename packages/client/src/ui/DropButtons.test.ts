import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DropButtons } from "./DropButtons";

const html = (lang: "fr" | "en" = "fr", showWorld = true): string =>
  renderToStaticMarkup(createElement(DropButtons, { lang, showWorld, onWorld: () => undefined }));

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
  it("l'océan est une icône gravée, sans rien d'écrit ; son nom est dit à voix haute", () => {
    const markup = html();
    expect(markup.match(/<svg/g)).toHaveLength(1);
    expect(markup).toContain('aria-label="Voir l’océan"');
    expect(markup.replace(/<[^>]*>/g, "")).toBe("");
  });

  it("la récolte auto n'y est plus : elle est écrite sous la goutte (ADR 0097)", () => {
    expect(html()).not.toContain('data-testid="auto-harvest"');
    expect(html("fr", false)).toBe("");
  });

  it("la goutte ne dépasse jamais sa page : la règle de largeur de toutes les planches", () => {
    const lens = /\n\.lens \{[^}]*\n\s+width:\s*([^;]+);/.exec(appCss)?.[1] ?? "";
    expect(lens).toMatch(/^min\(.*\b100%\)$/);
  });
});
