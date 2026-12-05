import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SanctionSheet } from "./SanctionSheet";

/**
 * Les feuilles de style et la racine telles qu'elles sont écrites : les tests ne chargent pas le
 * CSS, donc on les lit sur le disque (le client n'a pas les types de Node : le module est pris
 * tel quel).
 */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
        readdirSync: (path: URL, options: { recursive: true }) => string[];
      };
    };
  }
).process.getBuiltinModule("node:fs");
const src = new URL("../", import.meta.url);
const read = (path: string): string => disk.readFileSync(new URL(path, src), "utf8");
const tokensCss = read("theme/tokens.css");
const sheets = disk
  .readdirSync(src, { recursive: true })
  .map((path) => path.replaceAll("\\", "/"))
  .filter((path) => path.endsWith(".css"));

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

/**
 * Les couches des règles d'une feuille : sélecteur et valeur de `z-index`, jetons résolus.
 * `auto` ne crée pas de couche : il est laissé de côté.
 */
function layers(css: string): { selector: string; layer: number }[] {
  const token = (name: string): number =>
    Number(new RegExp(`${name}:\\s*(\\d+)`).exec(tokensCss)?.[1] ?? Number.NaN);
  const rules = [...css.matchAll(/([^{}]+)\{[^{}]*?z-index:\s*([^;]+);/g)];
  return rules
    .filter((rule) => rule[2]?.trim() !== "auto")
    .map((rule) => {
      const value = (rule[2] ?? "").trim();
      const name = /var\((--[a-z-]+)\)/.exec(value)?.[1];
      return {
        selector: (rule[1] ?? "").trim(),
        layer: name === undefined ? Number(value) : token(name),
      };
    });
}

/** Les fiches posées à la racine (main.tsx), devant tout ; l'ordre de la racine les départage. */
const ROOT_SHEETS = [
  "ui/CrashScreen.css",
  "ui/LinkArrivalSheet.css",
  "ui/OnDemand.css",
  "ui/SanctionSheet.css",
  "ui/SessionLostSheet.css",
];

describe("la fenêtre d'une sanction est la fiche du dessus", () => {
  const top = Number(/--layer-top:\s*(\d+)/.exec(tokensCss)?.[1]);

  it("elle est sur la couche du dessus", () => {
    expect(render("avertissement")).toContain("sanction-veil");
    expect(layers(read("ui/SanctionSheet.css"))).toEqual([
      { selector: expect.stringContaining(".veil.sanction-veil") as string, layer: top },
    ]);
  });

  it("toute autre couche de toutes les feuilles du site est dessous, sauf les fiches de la racine", () => {
    expect(sheets.length).toBeGreaterThan(20);
    const onTop = sheets.filter((path) => layers(read(path)).some((rule) => rule.layer >= top));
    expect(onTop.sort()).toEqual(ROOT_SHEETS);
    for (const path of sheets) {
      for (const rule of layers(read(path))) {
        expect(rule.layer, `${path} ${rule.selector}`).toBeLessThanOrEqual(top);
      }
    }
  });

  it("à la racine, elle vient après la fiche du lien et avant la session perdue", () => {
    const root = read("main.tsx");
    const at = (name: string): number => root.indexOf(`<${name}`);
    expect(at("LinkArrivalSheet")).toBeGreaterThan(0);
    expect(at("LinkArrivalSheet")).toBeLessThan(at("SanctionSheet"));
    expect(at("SanctionSheet")).toBeLessThan(at("SessionLostSheet"));
  });
});
