import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SanctionSheet } from "./SanctionSheet";

/**
 * Les feuilles de style telles qu'elles sont écrites : les tests ne chargent pas le CSS, donc on
 * les lit sur le disque (le client n'a pas les types de Node : le module est pris tel quel).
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
const read = (path: string): string => disk.readFileSync(new URL(path, import.meta.url), "utf8");
const appCss = read("../theme/app.css");
const tokensCss = read("../theme/tokens.css");
const sheetCss = read("./SanctionSheet.css");

/**
 * La fenêtre de l'avertissement (R-142d2) : son texte, « J'ai compris », pas de croix ni de clic
 * à côté pour la fermer ; rien pour une sorte que le site ne connaît pas encore.
 */
const render = (sorte: string, lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(
    createElement(SanctionSheet, {
      notice: { id: 3, sorte },
      lang,
      onSeen: () => Promise.resolve(true),
    }),
  );

describe("la fenêtre d'une sanction", () => {
  it("l'avertissement : son titre, son texte et « J'ai compris », sans autre sortie", () => {
    const html = render("avertissement");
    expect(html).toContain('role="alertdialog"');
    expect(html).toContain(">Avertissement</h2>");
    expect(html).toContain("pillages arrangés. C’est interdit.");
    expect(html).toContain(">J’ai compris</button>");
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(render("avertissement", "en")).toContain(">I understand</button>");
  });

  it("une sorte que le site ne connaît pas encore : pas de fenêtre", () => {
    expect(render("bannissement")).toBe("");
  });
});

/** Les couches des règles d'une feuille : sélecteur et valeur de `z-index`, jetons résolus. */
function layers(css: string): { selector: string; layer: number }[] {
  const token = (name: string): number =>
    Number(new RegExp(`${name}:\\s*(\\d+)`).exec(tokensCss)?.[1] ?? Number.NaN);
  return [...css.matchAll(/([^{}]+)\{[^{}]*?z-index:\s*([^;]+);/g)].map((rule) => {
    const value = (rule[2] ?? "").trim();
    const name = /var\((--[a-z-]+)\)/.exec(value)?.[1];
    return {
      selector: (rule[1] ?? "").trim(),
      layer: name === undefined ? Number(value) : token(name),
    };
  });
}

describe("la fenêtre d'une sanction est la fiche du dessus", () => {
  it("elle porte sa couche à elle", () => {
    const html = render("avertissement");
    expect(html).toContain("sanction-veil");
    expect(layers(sheetCss)).toEqual([
      { selector: expect.stringContaining(".veil.sanction-veil") as string, layer: 55 },
    ]);
  });

  it("devant toute fiche du jeu (l'absence, le coffre), derrière la seule page de titre", () => {
    const sanction = layers(sheetCss)[0]?.layer ?? 0;
    const game = layers(appCss).filter((rule) => !rule.selector.includes(".opening"));
    expect(game.length).toBeGreaterThan(5);
    for (const rule of game) expect(rule.layer, rule.selector).toBeLessThan(sanction);
    const opening = layers(appCss).find((rule) => rule.selector.includes(".opening"));
    expect(opening?.layer).toBeGreaterThan(sanction);
  });
});
