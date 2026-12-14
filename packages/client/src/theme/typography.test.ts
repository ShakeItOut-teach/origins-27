import { describe, expect, it } from "vitest";

/** Les feuilles et l'entrée du jeu telles qu'elles sont écrites (le client n'a pas les types de Node). */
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
const sheets = disk
  .readdirSync(src, { recursive: true })
  .filter((path) => path.endsWith(".css"))
  .map((path) => ({ path, text: read(path) }));

describe("un texte qui se lit sur un téléphone (ADR 0098, charte § 4)", () => {
  it("la plus petite taille de l'échelle est 12 px", () => {
    expect(read("theme/tokens.css")).toMatch(/--font-size-1:\s*12px;/);
  });

  it("aucune feuille n'écrit de texte sous 12 px", () => {
    const tiny = sheets.flatMap(({ path, text }) =>
      [...text.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)]
        .filter((found) => Number(found[1]) < 12)
        .map((found) => `${path} : ${found[0]}`),
    );
    expect(tiny).toEqual([]);
  });

  it("aucune feuille n'écrit une taille relative plus petite que son parent (em, rem, %)", () => {
    // Sa vraie taille dépend du parent : on ne peut pas vérifier qu'elle reste à 12 px ou plus.
    const shrunk = sheets.flatMap(({ path, text }) =>
      [...text.matchAll(/font-size:\s*(\d*\.?\d+)(em|rem|%)/g)]
        .filter((found) => Number(found[1]) < (found[2] === "%" ? 100 : 1))
        .map((found) => `${path} : ${found[0]}`),
    );
    expect(shrunk).toEqual([]);
  });

  it("Spectral est chargé en 500 (droit et italique), jamais en 400", () => {
    const main = read("main.tsx");
    expect(main).toContain('"@fontsource/spectral/500.css"');
    expect(main).toContain('"@fontsource/spectral/500-italic.css"');
    expect(main).not.toMatch(/spectral\/400/);
  });

  it("le texte courant est en graisse 500", () => {
    const body = /\nbody\s*\{([^}]*)\}/.exec(read("theme/app.css"))?.[1] ?? "";
    expect(body).toContain("font-family: var(--font-text)");
    expect(body).toContain("font-weight: 500");
  });
});
