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
        lang: "fr",
        id: "vacuole",
        level: 2,
        onClose: () => undefined,
        titleId: "titre-fiche",
      }),
    );
    expect(html).toMatch(/<h2 id="titre-fiche">Vacuole<\/h2>/);
  });

  it("la fiche passe par Dialog, sans voile ni rôle faits à la main", () => {
    const sheet = app.slice(app.indexOf("function OrganelleSheet("));
    const body = sheet.slice(0, sheet.indexOf("\n}\n"));
    expect(body).toContain("<Dialog");
    expect(body).toContain("titleId");
    expect(body).not.toContain('role="dialog"');
    expect(body).not.toContain("onClick={onClose}");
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
