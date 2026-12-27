import { ZONE_COUNT } from "@o27/core";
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
  it("aucun dégradé hors de tokens.css (G-59)", () => {
    const found = sheets.filter(({ text }) => text.includes("gradient(")).map(({ path }) => path);
    expect(found.map((path) => path.replaceAll("\\", "/"))).toEqual(["theme/tokens.css"]);
  });

  it("la goutte a son eau à chaque zone, en marches nettes (G-29)", () => {
    const tokens = read("theme/tokens.css");
    for (let zone = 0; zone <= ZONE_COUNT; zone += 1) {
      expect(tokens).toMatch(
        new RegExp(
          `--drop-water-${String(zone)}: radial-gradient\\([^;]+46% 74%,[^;]+--cut-water-${String(zone)}\\) 74% 100%`,
        ),
      );
    }
  });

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

  it("le jeu ne télécharge qu'une police, Plex Mono pour les chiffres (ADR 0138)", () => {
    const fonts = [...read("main.tsx").matchAll(/"@fontsource\/([^"]+)"/g)].map(
      (found) => found[1],
    );
    expect(fonts).toEqual(["ibm-plex-mono/500.css"]);
  });

  it("le texte courant est dans la police du système, en graisse normale (ADR 0138)", () => {
    const body = /\nbody\s*\{([^}]*)\}/.exec(read("theme/app.css"))?.[1] ?? "";
    expect(body).toContain("font-family: var(--font-text)");
    expect(body).toContain("font-weight: 400");
  });
});

describe("les titres en demi-gras, sans capitales (ADR 0117, ADR 0138)", () => {
  it("la police des titres et du texte est celle du système, sans téléchargement", () => {
    const tokens = read("theme/tokens.css");
    expect(tokens).toMatch(/--font-title:\s*"Segoe UI", system-ui/);
    expect(tokens).toMatch(/--font-text:\s*"Segoe UI", system-ui/);
  });

  // Toutes les règles de toutes les feuilles, sélecteur par sélecteur, commentaires retirés.
  const rules = sheets.flatMap(({ path, text }) =>
    [...text.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]*)\{([^{}]*)\}/g)].flatMap((found) =>
      (found[1] ?? "")
        .split(",")
        .map((selector) => selector.trim())
        .filter((selector) => selector !== "" && !selector.startsWith("@"))
        .map((selector) => ({ path, selector, body: found[2] ?? "" })),
    ),
  );
  const isTitle = (body: string): boolean => /font-family:\s*var\(--font-title\)/.test(body);
  const titles = [
    ...new Set(rules.filter((rule) => isTitle(rule.body)).map((rule) => rule.selector)),
  ];
  const last = (body: string, property: string): string | null => {
    const values = [...body.matchAll(new RegExp(`(?:^|[;\\s])${property}:\\s*([^;]+);`, "g"))];
    return values.at(-1)?.[1]?.trim() ?? null;
  };
  // Ce que le titre reçoit vraiment : de ses parents (héritage), puis de chaque règle qui le vise.
  const seen = (selector: string, property: string): string | null => {
    const parts = selector.split(/\s*[\s>+~]\s*/);
    const parents = parts.slice(0, -1).map((_, index) => parts.slice(0, index + 1).join(" "));
    let value: string | null = null;
    for (const from of [...parents, selector]) {
      for (const rule of rules.filter((candidate) => candidate.selector === from)) {
        value = last(rule.body, property) ?? value;
      }
    }
    return value;
  };
  const plain = (spacing: string | null): boolean =>
    spacing === null || /^(0|0em|normal)$/.test(spacing);

  const FILM_TITLE = ".film-title";

  it("le gros titre du film de l'arrivée est en 700, comme le film accepté (ADR 0184)", () => {
    expect(titles).toContain(FILM_TITLE);
    expect(seen(FILM_TITLE, "font-weight")).toBe("700");
  });

  it("chaque titre est en 600, sans capitales ni interlettrage, même reçus d'une autre règle", () => {
    const wrong = titles
      .filter(
        (selector) =>
          (selector !== FILM_TITLE && seen(selector, "font-weight") !== "600") ||
          seen(selector, "text-transform") === "uppercase" ||
          !plain(seen(selector, "letter-spacing")),
      )
      .map((selector) => selector);
    expect(wrong).toEqual([]);
  });

  it("G-41 : les titres de l'onglet Amis et le nom signalé sont en 600", () => {
    for (const title of [".friends-title", ".friends-name", ".names-name"]) {
      expect(titles).toContain(title);
      expect(seen(title, "font-weight")).toBe("600");
    }
  });

  it("ce qui est dans un titre, sans changer de police, n'a ni capitales ni interlettrage", () => {
    const wrong = rules
      .filter((rule) =>
        titles.some(
          (title) =>
            rule.selector !== title &&
            new RegExp(`^${title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s:>+~]`).test(
              rule.selector,
            ),
        ),
      )
      .filter((rule) => last(rule.body, "font-family") === null)
      .filter(
        (rule) =>
          last(rule.body, "text-transform") === "uppercase" ||
          !plain(last(rule.body, "letter-spacing")),
      )
      .map((rule) => `${rule.path} : ${rule.selector}`);
    expect(wrong).toEqual([]);
  });

  it("le jeu ne charge plus le Bodoni", () => {
    expect(read("main.tsx")).not.toMatch(/bodoni/i);
  });
});
