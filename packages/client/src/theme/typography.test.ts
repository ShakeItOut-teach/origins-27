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

  it("une seule taille sous 12 px : l'étiquette du rang d'une cellule fille, à 10 px (ADR 0107)", () => {
    const tokens = read("theme/tokens.css");
    const small = [...tokens.matchAll(/--font-size-([a-z0-9-]+):\s*(\d+)px;/g)]
      .filter((found) => Number(found[2]) < 12)
      .map((found) => `${found[1] ?? ""}=${found[2] ?? ""}`);
    expect(small).toEqual(["tag=10"]);
    // Le jeton ne sert qu'au chiffre de l'étiquette, jamais à un texte.
    const users = sheets
      .filter(({ text }) => text.includes("var(--font-size-tag)"))
      .map(({ path }) => path.replaceAll("\\", "/"));
    expect(users).toEqual(["ui/TroopGlyph.css"]);
    const sheet = read("ui/TroopGlyph.css");
    expect(sheet.match(/var\(--font-size-tag\)/g)).toHaveLength(1);
    expect(sheet).toMatch(/\.troop-rank \{[^}]*var\(--font-size-tag\)/);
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

describe("les titres en Spectral gras, sans capitales (ADR 0117)", () => {
  it("la police des titres est Spectral", () => {
    expect(read("theme/tokens.css")).toMatch(/--font-title:\s*"Spectral"/);
  });

  it("chaque règle en police de titre est en 600, sans capitales forcées ni interlettrage", () => {
    const wrong = sheets.flatMap(({ path, text }) =>
      [...text.matchAll(/([^{}]*)\{([^{}]*)\}/g)]
        .filter((found) => /font-family:\s*var\(--font-title\)/.test(found[2] ?? ""))
        .filter((found) => {
          const body = found[2] ?? "";
          return (
            !/font-weight:\s*600;/.test(body) ||
            /text-transform:\s*uppercase/.test(body) ||
            /letter-spacing:/.test(body)
          );
        })
        .map((found) => `${path} : ${(found[1] ?? "").trim()}`),
    );
    expect(wrong).toEqual([]);
  });

  it("le jeu ne charge plus le Bodoni", () => {
    expect(read("main.tsx")).not.toMatch(/bodoni/i);
  });
});
