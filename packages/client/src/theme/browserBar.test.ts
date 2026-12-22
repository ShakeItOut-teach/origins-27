import { describe, expect, it } from "vitest";
import { ARRIVAL_SCENES, descentStops, sceneBar, waterToken } from "../game/arrivalScreen";

/** Les fichiers tels qu'ils sont servis (le client n'a pas les types de Node). */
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

const tokens = read("./tokens.css");
const page = read("../../index.html");
const manifest = JSON.parse(read("../../public/manifest.webmanifest")) as Record<string, unknown>;
const arrival = read("../ui/Arrival.css");

/** La valeur écrite d'un jeton de `tokens.css`, en minuscules, ou null. */
function token(name: string): string | null {
  const escaped = name.replace(/[-]/g, "\\-");
  return new RegExp(`${escaped}\\s*:\\s*([^;]+);`).exec(tokens)?.[1]?.trim().toLowerCase() ?? null;
}

/** Le contenu d'une balise `<meta name="…">` d'une page, ou null. */
function meta(html: string, name: string): string | null {
  return (
    new RegExp(`<meta\\s+name="${name}"\\s+content="([^"]*)"`).exec(html)?.[1]?.toLowerCase() ??
    null
  );
}

/**
 * La barre du navigateur et l'écran de lancement de l'application installée se fondent dans le
 * haut du jeu, dans la nuit de la charte v3 (G-27, ADR 0138) : jamais le papier de l'Atlas.
 */
describe("la barre du navigateur a la couleur du haut du jeu (G-27)", () => {
  it("la balise theme-color est l'en-tête, --bar", () => {
    expect(token("--bar")).toMatch(/^#[0-9a-f]{6}$/);
    expect(meta(page, "theme-color")).toBe(token("--bar"));
  });

  it("l'application installée : sa barre est --bar, son écran de lancement la nuit, --night", () => {
    expect(manifest.theme_color).toBe(token("--bar"));
    expect(manifest.background_color).toBe(token("--night"));
  });

  it("sur iPhone, installé, la barre d'état est sombre, jamais blanche", () => {
    expect(meta(page, "apple-mobile-web-app-status-bar-style")).toBe("black");
  });

  it("à l'arrivée, la barre prend l'eau que peint l'écran, un jeton qui existe", () => {
    const painted = {
      apex: /\.arrival-scene\.is-apex\s*\{\s*background:\s*var\((--[\w-]+)\)/.exec(arrival)?.[1],
      birth: /\.arrival-scene\.is-birth\s*\{\s*background:\s*var\((--[\w-]+)\)/.exec(arrival)?.[1],
    };
    expect(sceneBar("apex")).toBe(painted.apex);
    expect(sceneBar("birth")).toBe(painted.birth);
    for (const scene of ARRIVAL_SCENES) {
      const bar = sceneBar(scene);
      if (bar !== null) expect(token(bar)).toMatch(/^#[0-9a-f]{6}$/);
    }
    for (const stop of descentStops()) {
      expect(token(waterToken(stop.zone))).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});

/**
 * La page de présentation garde le papier de l'Atlas jusqu'à sa refonte (charte § 12) : sa barre
 * a la couleur de son papier. Le jour où elle passe à la nuit, ce test le rappelle.
 */
describe("la page de présentation : sa barre a la couleur de son propre fond", () => {
  for (const path of ["../../public/decouvrir/index.html", "../../public/discover/index.html"]) {
    it(path, () => {
      const html = read(path);
      const paper = /--paper:\s*(#[0-9a-fA-F]{6})/.exec(html)?.[1]?.toLowerCase();
      expect(html).toMatch(/body\{[^}]*background:var\(--paper\)/);
      expect(meta(html, "theme-color")).toBe(paper);
    });
  }
});
