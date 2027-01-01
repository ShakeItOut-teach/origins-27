import { createPlayer } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { levelView } from "../game/levelButton";
import { heldLegend } from "./legend.fixture";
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
const file = disk.readFileSync(new URL("./OrganelleSheet.tsx", import.meta.url), "utf8");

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
        view: levelView(createPlayer(7, 0, 1000), "vacuole"),
        legend: heldLegend(false),
        onAct: () => undefined,
        onClose: () => undefined,
        titleId: "titre-fiche",
      }),
    );
    expect(html).toMatch(/<h2 id="titre-fiche">Vacuole<\/h2>/);
  });

  it("à 320 px, un nom savant long n'élargit pas la fiche", () => {
    const css = disk.readFileSync(new URL("./OrganelleSheet.css", import.meta.url), "utf8");
    const narrow = css.slice(css.indexOf("@media (max-width: 359px) {"));
    const rule = /\.sheet\.organelle-sheet:not\(\.is-full\) > \.sheet-head \{([^}]*)\}/.exec(
      narrow,
    );
    expect(rule?.[1]).toContain("grid-template-columns: auto 1fr auto minmax(0, var(--space-3));");
    expect(rule?.[1]).toContain("padding-right: 0;");
  });

  it("la fiche passe par Dialog, sans voile ni rôle faits à la main", () => {
    const body = file.slice(file.indexOf("function OrganelleSheet("));
    expect(body).toContain("<Dialog");
    expect(body).toContain("titleId");
    expect(body).not.toContain('role="dialog"');
    expect(body).not.toContain("onClick={onClose}");
  });

  it("le bouton de niveau est dans la tête, qui reste en haut quand la fiche défile", () => {
    const css = disk.readFileSync(new URL("./OrganelleSheet.css", import.meta.url), "utf8");
    const head = /\.organelle-sheet > \.sheet-head \{([^}]*)\}/.exec(css)?.[1];
    expect(head).toContain("position: sticky");
    expect(head).toContain("z-index: var(--layer-sheet-head)");
    const state = { ...createPlayer(7, 0, 1000), tier: 4 };
    const html = renderToStaticMarkup(
      createElement(SheetHead, {
        ...{ state, id: "mitochondrion", lang: "fr", view: levelView(state, "mitochondrion") },
        legend: heldLegend(false),
        onAct: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(html.replace(/^<link [^>]*>/, "")).toMatch(
      /^<div class="sheet-head">[^]*data-testid="sheet-action"[^]*<\/div>$/,
    );
  });

  it("la fiche d'un organite ne porte aucun lien vers sa page (ADR 0125, décision 4)", () => {
    const body = file.slice(file.indexOf("function OrganelleSheet("));
    const parts = [...body.matchAll(/<([A-Z]\w+)/g)].map(([, name]) => name);
    expect(parts).toContain("SheetHead");
    expect(parts.filter((name) => /Link|Home|House/.test(name ?? ""))).toEqual([]);
    expect(body).not.toMatch(/buildingPage|heroesPage|buildingHomeLink/);
  });
});
