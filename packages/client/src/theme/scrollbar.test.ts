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
