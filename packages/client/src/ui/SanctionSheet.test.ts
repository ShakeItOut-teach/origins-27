import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { layerNumber } from "../game/sheetRules";
import { CrashScreen } from "./CrashScreen";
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

  it("l'ami pillé lit son texte, jamais « a reçu des ressources »", () => {
    const fr = render("avertissement_pille");
    expect(fr).toContain("Un ami vous a pillé toujours dans le même sens.");
    expect(fr).not.toContain("a reçu des ressources");
    const en = render("avertissement_pille", "en");
    expect(en).toContain("A friend has kept raiding you");
    expect(en).not.toContain("received resources");
    expect(render("avertissement")).toContain("a reçu des ressources");
    expect(render("avertissement", "en")).toContain("received resources");
  });

  it("une sorte que le site ne connaît pas encore : pas de fenêtre", () => {
    expect(render("bannissement")).toBe("");
  });
});

/**
 * Les couches des règles d'une feuille : sélecteur et valeur de `z-index`, jetons résolus.
 * `auto` ne crée pas de couche : il est laissé de côté. La feuille est coupée à chaque `}` :
 * une lecture en une passe, qui reste rapide quand la machine est chargée.
 */
function layers(css: string): { selector: string; layer: number }[] {
  return css.split("}").flatMap((block) => {
    const open = block.lastIndexOf("{");
    const value = /z-index:\s*([^;]+);/.exec(block.slice(open + 1))?.[1]?.trim();
    if (open < 0 || value === undefined || value === "auto") return [];
    const head = block.slice(0, open);
    return [
      {
        selector: head.slice(head.lastIndexOf("{") + 1).trim(),
        layer: layerNumber(tokensCss, value),
      },
    ];
  });
}

/** Les fiches posées à la racine (main.tsx), devant tout ; l'ordre de la racine les départage. */
const ROOT_SHEETS = [
  "ui/AddressMoveSheet.css",
  "ui/BackNote.css",
  "ui/CrashScreen.css",
  "ui/LinkArrivalSheet.css",
  "ui/OnDemand.css",
  "ui/SanctionSheet.css",
  "ui/SessionLostSheet.css",
];

describe("la fenêtre d'une sanction est la fiche du dessus", () => {
  const top = layerNumber(tokensCss, "var(--layer-top)");

  it("elle est sur la couche du dessus", () => {
    expect(render("avertissement")).toContain("sanction-veil");
    expect(render("avertissement")).toContain("data-front");
    expect(layers(read("ui/SanctionSheet.css"))).toEqual([
      { selector: expect.stringContaining(".veil.sanction-veil") as string, layer: top },
    ]);
  });

  it("toute autre couche de toutes les feuilles du site est dessous, sauf les fiches de la racine", () => {
    expect(sheets.length).toBeGreaterThan(20);
    const all = sheets.map((path) => ({ path, rules: layers(read(path)) }));
    const onTop = all.filter((sheet) => sheet.rules.some((rule) => rule.layer >= top));
    expect(onTop.map((sheet) => sheet.path).sort()).toEqual(ROOT_SHEETS);
    const above = all.flatMap((sheet) =>
      sheet.rules
        .filter((rule) => !(rule.layer <= top))
        .map((rule) => `${sheet.path} ${rule.selector}`),
    );
    expect(above).toEqual([]);
  });

  it("l'attente d'un compte ou du jeu (ADR 0218) reste sous les fiches de la racine", () => {
    for (const reason of ["crowded", "silent"] as const) {
      const html = renderToStaticMarkup(createElement(CrashScreen, { lang: "fr", reason }));
      expect(html).toContain('class="crash crash-wait"');
    }
    expect(read("ui/CrashScreen.css")).toMatch(/\.crash\.crash-wait \{\s*z-index: auto;\s*\}/);
  });

  it("à la racine, elle vient après la fiche du lien et avant la session perdue", () => {
    const root = read("main.tsx");
    const at = (name: string): number => root.indexOf(`<${name}`);
    expect(at("LinkArrivalSheet")).toBeGreaterThan(0);
    expect(at("LinkArrivalSheet")).toBeLessThan(at("SanctionSheet"));
    expect(at("SanctionSheet")).toBeLessThan(at("SessionLostSheet"));
  });
});
