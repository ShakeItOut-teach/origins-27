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

  it("aucune taille relative ne descend sous la taille du parent : elle tomberait sous 12 px", () => {
    // 0,5 em d'un chiffre de 19 px donnait 9,5 px (relecture du gardien) : une petite taille
    // s'écrit avec l'échelle (var(--font-size-1)), jamais en fraction du parent.
    const shrinking = sheets.flatMap(({ path, text }) =>
      [...text.matchAll(/font-size:\s*(?:(\d*\.?\d+)(r?em|%)|(smaller|x-small|xx-small|small)\b)/g)]
        .filter(
          (found) => found[3] !== undefined || Number(found[1]) < (found[2] === "%" ? 100 : 1),
        )
        .map((found) => `${path} : ${found[0]}`),
    );
    expect(shrinking).toEqual([]);
  });

  it("un <small> sans taille écrite ne descend jamais sous 12 px", () => {
    const rule = /\nsmall\s*\{([^}]*)\}/.exec(read("theme/type.css"))?.[1] ?? "";
    expect(rule).toMatch(/font-size:\s*max\(var\(--font-size-1\),/);
    expect(read("main.tsx")).toContain('import "./theme/type.css";');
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
