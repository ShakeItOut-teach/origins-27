import { createPlayer } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SheetHead } from "./SheetHead";

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const app = disk.readFileSync(new URL("../App.tsx", import.meta.url), "utf8");

/**
 * La fiche d'un organite est une vraie fenêtre (F-12, G-17) : elle passe par `Dialog` (focus posé,
 * gardé et rendu, Échap qui la ferme) et son titre, le nom de l'organite, la nomme.
 */
describe("la fiche d'un organite, une fenêtre nommée", () => {
  it("le titre porte l'identifiant que la fenêtre relie", () => {
    const html = renderToStaticMarkup(
      createElement(SheetHead, {
        state: createPlayer(7, 0, 1000),
        lang: "fr",
        id: "vacuole",
        shown: { level: true, offer: true, capped: false },
        legend: {
          ...{ open: false, id: "aide", button: { current: null }, panel: { current: null } },
          toggle: () => undefined,
        },
        onClose: () => undefined,
        titleId: "titre-fiche",
      }),
    );
    expect(html).toMatch(/<h2 id="titre-fiche">Vacuole<\/h2>/);
  });

  it("le Centrosome a le même « ? » que les autres, et compte son propre geste", () => {
    const sheet = app.slice(app.indexOf("function OrganelleSheet("));
    expect(sheet.match(/useLegend\(/g)).toHaveLength(1);
    expect(sheet).toContain('useLegend(shape.full ? "foldHelpCentrosome" : "legendSheet")');
    const panel = disk.readFileSync(new URL("./TroopPanel.css", import.meta.url), "utf8");
    expect(panel).not.toContain("troops-help");
  });

  it("à 320 px, « Jonctions communicantes » n'élargit pas la fiche", () => {
    const css = disk.readFileSync(new URL("./OrganelleSheet.css", import.meta.url), "utf8");
    const narrow = css.slice(css.indexOf("@media (max-width: 359px) {"));
    const rule = /\.sheet\.organelle-sheet:not\(\.is-full\) > \.sheet-head \{([^}]*)\}/.exec(
      narrow,
    );
    expect(rule?.[1]).toContain("grid-template-columns: auto 1fr auto minmax(0, var(--space-3));");
    expect(rule?.[1]).toContain("padding-right: 0;");
  });

  it("la fiche passe par Dialog, sans voile ni rôle faits à la main", () => {
    const sheet = app.slice(app.indexOf("function OrganelleSheet("));
    const body = sheet.slice(0, sheet.indexOf("\n}\n"));
    expect(body).toContain("<Dialog");
    expect(body).toContain("titleId");
    expect(body).not.toContain('role="dialog"');
    expect(body).not.toContain("onClick={onClose}");
  });

  it("le « ? » de la fiche vient avant la barre du prix", () => {
    const sheet = app.slice(app.indexOf("function OrganelleSheet("));
    const body = sheet.slice(0, sheet.indexOf("\n}\n"));
    const parts = body.slice(body.indexOf("<Dialog"));
    expect(parts.indexOf("<SheetHead")).toBeLessThan(parts.lastIndexOf("{offer}"));
    expect(parts).not.toContain("<SheetLegend");
    const head = disk.readFileSync(new URL("./SheetHead.tsx", import.meta.url), "utf8");
    expect(head.indexOf("<SheetHelp")).toBeLessThan(head.indexOf("<GlyphClose"));
    expect(head.indexOf("<GlyphClose")).toBeLessThan(head.indexOf("<SheetLegend"));
  });

  it("la fiche d'un organite ne porte aucun lien vers sa page (ADR 0125, décision 4)", () => {
    const sheet = app.slice(app.indexOf("function OrganelleSheet("));
    const body = sheet.slice(0, sheet.indexOf("\n}\n"));
    const parts = [...body.matchAll(/<([A-Z]\w+)/g)].map(([, name]) => name);
    expect(parts).toContain("SheetHead");
    expect(parts.filter((name) => /Link|Home|House/.test(name ?? ""))).toEqual([]);
    expect(body).not.toMatch(/buildingPage|heroesPage|buildingHomeLink/);
  });
});
