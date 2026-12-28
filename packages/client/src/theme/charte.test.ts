import { describe, expect, it } from "vitest";

/** Les fichiers du client tels qu'ils sont écrits (le client n'a pas les types de Node). */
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
const files = disk
  .readdirSync(src, { recursive: true })
  .filter((path) => /\.(tsx?|css)$/.test(path) && !/\.test\.tsx?$/.test(path))
  .map((path) => ({ path, text: disk.readFileSync(new URL(path, src), "utf8") }));

const sheet = (path: string): string =>
  files.find((file) => file.path.replaceAll("\\", "/") === path)?.text ?? "";

/**
 * G-35 : un texte en UTF-8 relu comme du Windows-1252 (« é » devient « Ã© », « → » devient
 * « â†’ »). Le même détecteur que `packages/data/src/charte.test.ts` : l'octet de tête relu
 * (« Â », « Ã », « Å », « â »…), suivi d'un caractère de 0x80 à 0xBF ou d'un signe de 0x80 à 0x9F
 * de Windows-1252, que le français n'écrit jamais là.
 */
const CP1252_HIGH = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
const DAMAGED = new RegExp(`[ÂÃÄÅÆËâ][\\u0080-\\u00BF${CP1252_HIGH}]`, "u");
const damage = (text: string) =>
  new TextDecoder("windows-1252").decode(new TextEncoder().encode(text));

describe("la charte dans le code du client (docs/identite/charte.md, partie 13)", () => {
  it("le détecteur voit chaque signe abîmé, et pas le français bien écrit", () => {
    for (const sign of ["é", "É", "×", "→", "’", "★", "✓", "●", "–", "·", "œ"]) {
      expect(DAMAGED.test(damage(`Un ${sign} ici`)), sign).toBe(true);
    }
    expect(DAMAGED.test("Un âge, une tâche · Île — œuvre, réglé…")).toBe(false);
  });

  it("G-35 : aucun texte abîmé par un double encodage dans le code", () => {
    const broken = files.filter(({ text }) => DAMAGED.test(text)).map(({ path }) => path);
    expect(broken).toEqual([]);
  });

  it("G-53 : aucun fichier du client, hors game/motion.ts, ne lit prefers-reduced-motion", () => {
    const found = files
      .filter(({ path, text }) => /\.tsx?$/.test(path) && text.includes("prefers-reduced-motion"))
      .map(({ path }) => path.replaceAll("\\", "/"));
    expect(found).toEqual(["game/motion.ts"]);
  });

  it("C-15, G-45 : chaque jeton de docs/identite/jetons.json a sa variable dans tokens.css", () => {
    const tokensSheet = sheet("theme/tokens.css");
    const book = JSON.parse(
      disk.readFileSync(new URL("../../../docs/identite/jetons.json", src), "utf8"),
    ) as Record<string, { tokens?: { name: string; value: string }[] }>;
    const tokens = Object.values(book).flatMap((part) => part.tokens ?? []);
    expect(tokens.some(({ name }) => name === "radius-round")).toBe(true);
    const missing = tokens
      .filter(({ name, value }) => !tokensSheet.includes(`--${name}: ${value};`))
      .map(({ name }) => name);
    expect(missing).toEqual([]);
  });

  it("chaque jeton lu par une feuille de style existe", () => {
    const all = files.map(({ text }) => text).join("\n");
    const known = new Set([...all.matchAll(/(--[\w-]+)["']?\]?\s*[:,]/g)].map(([, name]) => name));
    const lost = files
      .filter(({ path }) => path.endsWith(".css"))
      .flatMap(({ path, text }) =>
        [...text.matchAll(/var\(\s*(--[\w-]+)\s*\)/g)]
          .filter(([, name]) => !known.has(name))
          .map(([, name]) => `${path.replaceAll("\\", "/")} ${name ?? ""}`),
      );
    expect(lost).toEqual([]);
  });

  it("G-59 : aucun dégradé hors de tokens.css", () => {
    const found = files
      .filter(({ path, text }) => path.endsWith(".css") && text.includes("gradient("))
      .map(({ path }) => path.replaceAll("\\", "/"));
    expect(found).toEqual(["theme/tokens.css"]);
  });

  it("la garde estimée a les hachures du dessin accepté (ADR 0174)", () => {
    const hatch = /--guard-hatch: ([^;]*);/.exec(sheet("theme/tokens.css"))?.[1];
    expect(hatch).toContain("repeating-linear-gradient");
    expect(hatch).toContain("rgba(238, 241, 247, 0.3)");
    expect(sheet("ui/TargetForecast.css")).toContain("background: var(--guard-hatch)");
  });

  it("G-05 : les gravures d'une fiche d'envoi ont les tailles écrites pour elle", () => {
    const sizes = ["ui/SendSheet.css", "ui/PartyPicker.css"].flatMap((path) =>
      [...sheet(path).matchAll(/ (?:img|\.cut-art) \{\s*width: (\d+)px;\s*height: (\d+)px;/g)].map(
        ([, width, height]) => `${width ?? ""}x${height ?? ""}`,
      ),
    );
    expect(sizes).toEqual(["88x88", "40x40"]);
    expect(sheet("ui/HeroMedal.css")).toMatch(/\.hero-medal \{[^}]*width: 40px;\s*height: 40px;/);
    expect(sheet("ui/HeroStrip.css")).not.toContain(".hero-medal {\n  width");
  });

  it("G-05 : dans la rangée des héros, seule la marque dans son rond mesure 14 px", () => {
    const small = [...sheet("ui/HeroStrip.css").matchAll(/([^{}]+)\{[^{}]*width: 14px;/g)];
    expect(small.map(([, selector]) => selector?.trim())).toEqual([".hero-strip-badge .line-icon"]);
    expect(sheet("ui/HeroStrip.tsx")).toContain('<LineIcon name="route" size={20} />');
  });

  it("G-05 : la fiche d'un joueur et le classement ont les tailles écrites pour un portrait", () => {
    const sizes = ["ui/PlayerCard.css", "ui/RankingSheet.css"].map(
      (path) => /-face \{\s*width: (\d+px);\s*height: \1;/.exec(sheet(path))?.[1],
    );
    expect(sizes).toEqual(["140px", "40px"]);
    expect(sheet("ui/PlayerCard.css")).toMatch(
      /max-height: 600px\) \{\s*\.player-face \{\s*width: 104px;\s*height: 104px;/,
    );
  });

  it("G-05 : une place de l'onglet Amis, une ligne de « Vos amis » et l'arrivée ont les leurs", () => {
    const place = [
      ...sheet("ui/FriendPlaces.css").matchAll(/-image[^{}]*\{[^{}]*?width: (\d+)px;/g),
    ];
    expect(place.map(([, width]) => width)).toEqual(["52", "48"]);
    const capsule = [
      ...sheet("ui/FriendPlaces.css").matchAll(/\.friend-capsule \{[^{}]*?width: (\d+)px;/g),
    ];
    expect(capsule.map(([, width]) => width)).toEqual(["56", "48"]);
    expect(sheet("ui/FriendList.css")).toMatch(/-face \{[^}]*width: 40px;\s*height: 40px;/);
    expect(sheet("ui/InvitedBy.css")).toMatch(/-face \{[^}]*width: 60px;\s*height: 60px;/);
  });

  it("G-05 : le bouton « lecture » du film a les tailles écrites pour lui", () => {
    const film = sheet("ui/ArrivalFilm.css");
    expect(film).toMatch(
      /\n\.film-play \{\s*--film-play: calc\(var\(--touch\) \* 2\);\s*width: var\(--film-play\);\s*height: var\(--film-play\);/,
    );
    expect(film).toMatch(/\n\.film-play \.line-icon \{\s*width: 50%;\s*height: 50%;/);
    expect(film).toMatch(
      /@media \(max-height: 540px\) and \(max-width: 539px\) \{\s*\.film-play \{\s*--film-play: 80px;/,
    );
  });

  it("G-42, G-46 : une place de l'onglet Amis a un interligne et un filet permis", () => {
    const css = sheet("ui/FriendPlaces.css");
    const heights = [...css.matchAll(/line-height: ([^;]+);/g)].map(([, height]) => height);
    expect(heights.filter((height) => !["1", "1.35"].includes(height ?? ""))).toEqual([]);
    const lines = [...css.matchAll(/([\d.]+)px (?:solid|dashed)/g)].map(([, width]) => width);
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.filter((width) => width !== "1")).toEqual([]);
  });

  it("G-15 : une place et une ligne d'ami répondent au toucher", () => {
    const css = sheet("ui/FriendList.css");
    const pressed = String.raw`:is\(button\.friend-place, \.friend-row\)`;
    expect(css).toMatch(
      new RegExp(`${pressed}:active \\{\\s*transform: translateY\\(1px\\);[^}]*--dur-press`),
    );
    expect(css).toMatch(
      new RegExp(`reduced-motion: reduce\\) \\{\\s*${pressed}:active \\{\\s*transform: none;`),
    );
    expect(css).toMatch(
      new RegExp(`hover: hover\\) \\{\\s*${pressed}:hover \\{\\s*background: var\\(--raised\\);`),
    );
  });

  it("le score du classement ne règle ni le Concours ni le banc", () => {
    expect(sheet("ui/RankingSheet.css")).not.toMatch(/^\.rank-score/m);
    expect(sheet("ui/RankingSheet.css")).toContain(".rank-line .rank-score {");
  });

  it("le QR code garde une taille lisible en paysage", () => {
    expect(sheet("ui/FriendQr.css")).toContain(
      "width: min(100%, max(clamp(160px, 100dvh - 156px, 240px), 100dvh - 280px));",
    );
  });

  it("sur une ligne de cellule fille, l'anneau du curseur reste sur sa piste", () => {
    const css = sheet("ui/TroopSlider.css");
    expect(css).toMatch(/\.is-line \.slider-track-range:focus-visible \{\s*outline: 0;/);
    expect(css).toMatch(
      /\.is-line \.slider-track:has\(\.slider-track-range:focus-visible\) \{[^}]*outline: 2px solid var\(--accent\);\s*outline-offset: -2px;/,
    );
  });
});
