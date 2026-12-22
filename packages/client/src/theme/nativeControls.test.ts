import { describe, expect, it } from "vitest";

/** Les feuilles de style telles qu'elles sont écrites (le client n'a pas les types de Node). */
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
const sheets = disk
  .readdirSync(src, { recursive: true })
  .filter((path) => path.endsWith(".css"))
  .map((path) => ({ path, text: disk.readFileSync(new URL(path, src), "utf8") }));

/** Les règles d'une feuille, commentaires retirés : le sélecteur et ce qu'il dit. */
function rules(text: string): { selector: string; body: string }[] {
  return [...text.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]*)\{([^{}]*)\}/g)].map(
    (found) => ({ selector: (found[1] ?? "").trim(), body: found[2] ?? "" }),
  );
}
const all = sheets.flatMap(({ path, text }) => rules(text).map((rule) => ({ path, ...rule })));

/** Les noms de l'Atlas que `tokens.css` renvoie encore vers la v3 (charte § 3). */
const tokens = disk.readFileSync(new URL("./tokens.css", import.meta.url), "utf8");
const atlasBlock = tokens.slice(tokens.indexOf("Les noms de l'Atlas"));
const atlasNames = [
  ...atlasBlock.slice(0, atlasBlock.indexOf("/*")).matchAll(/(--[\w-]+):\s*var\(--[\w-]+\);/g),
].map((found) => found[1] ?? "");

/** Ce que dit une propriété dans chaque règle du jeu : où, et quoi. */
function uses(property: string): { path: string; value: string }[] {
  return all.flatMap(({ path, body }) =>
    [...body.matchAll(new RegExp(`(?:^|[;\\s])${property}\\s*:\\s*([^;]+);`, "g"))].map(
      (found) => ({ path, value: (found[1] ?? "").trim() }),
    ),
  );
}

/**
 * Ce que dessine le navigateur lui-même (la liste qui s'ouvre sous un choix, la case à cocher, le
 * curseur) suit la nuit de la charte v3, jamais le thème clair d'origine (G-27, ADR 0138).
 */
describe("les contrôles du navigateur sont sombres (G-27)", () => {
  it("toute la page est déclarée sombre", () => {
    const page = all.filter((rule) => rule.selector === ":root" || rule.selector === "html");
    expect(page.some(({ body }) => /color-scheme:\s*dark;/.test(body))).toBe(true);
  });

  it("aucune règle du jeu ne la repasse en clair", () => {
    expect(uses("color-scheme").filter(({ value }) => value !== "dark")).toEqual([]);
  });

  it("la couleur d'une case ou d'un curseur est un jeton v3, jamais un nom de l'Atlas", () => {
    expect(atlasNames).toContain("--ink");
    expect(atlasNames).toContain("--prussian");
    const accents = uses("accent-color");
    expect(accents.length).toBeGreaterThan(0);
    for (const { path, value } of accents) {
      const name = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
      expect({ path, value, v3: name !== undefined && !atlasNames.includes(name) }).toEqual({
        path,
        value,
        v3: true,
      });
    }
  });
});

/**
 * Demande du propriétaire du 15/12/2026 (ADR 0122) : « Il y a énormément de petits décalages de
 * la barre d'outils du haut quand on change d'onglets [...] Ca doit rester fixé partout. »
 * Sur un ordinateur, la barre de défilement de la page paraissait d'un onglet à l'autre et
 * décalait tout de 7,5 px. Elle est cachée : la page défile toujours, et rien ne bouge.
 */
describe("la barre du haut ne bouge plus d'un onglet à l'autre (ADR 0122)", () => {
  it("la page ne montre pas de barre de défilement, là où le navigateur sait la cacher", () => {
    const html = all.filter((rule) => rule.selector === "html").map((rule) => rule.body);
    expect(html.some((body) => /scrollbar-width:\s*none;/.test(body))).toBe(true);
  });

  it("aucune règle ne garde de place à la barre : l'océan et les voiles vont d'un bord à l'autre", () => {
    const kept = all
      .filter((rule) => /scrollbar-gutter:\s*stable/.test(rule.body))
      .map((rule) => `${rule.path} : ${rule.selector}`);
    expect(kept).toEqual([]);
  });
});
