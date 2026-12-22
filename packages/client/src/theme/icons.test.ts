import { PIGMENT_HUES } from "@o27/data";
import type { PigmentId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { CORE } from "../cell/core";
import { LIGHT, SHADOW } from "../cell/engrave";
import { MEMBRANE_WAVES } from "../cell/membrane";
import { CELL_TINTS, cellTint } from "../cell/plate";

// Les icônes du jeu (écran d'accueil, lancement, onglet) sont fabriquées par
// `scripts/make-icons.cjs` (charte § 12, ADR 0155) : on ne les retouche jamais à la main, leurs
// couleurs sont celles des jetons, et les cinq constantes de la cellule que le script recopie sont
// celles du jeu (ADR 0118). Le reste du dessin de la cellule n'est pas comparé.

interface Bytes {
  readonly length: number;
  readonly [index: number]: number;
  readUInt32BE(offset: number): number;
  subarray(start: number, end?: number): Bytes;
  toString(encoding: "ascii"): string;
  equals(other: Bytes): boolean;
}

const node = (
  globalThis as unknown as {
    readonly process: { readonly getBuiltinModule: (name: string) => unknown };
  }
).process;
const { createRequire } = node.getBuiltinModule("node:module") as {
  readonly createRequire: (from: string) => (id: string) => unknown;
};
const { readFileSync } = node.getBuiltinModule("node:fs") as {
  readonly readFileSync: ((url: URL, encoding: "utf8") => string) & ((url: URL) => Bytes);
};
const { inflateSync } = node.getBuiltinModule("node:zlib") as {
  readonly inflateSync: (data: Bytes) => Bytes;
};
const { concat } = (
  node.getBuiltinModule("node:buffer") as { readonly Buffer: { concat: (list: Bytes[]) => Bytes } }
).Buffer;
interface Hash {
  update(data: Bytes | string): Hash;
  digest(encoding: "hex"): string;
}
const { createHash } = node.getBuiltinModule("node:crypto") as {
  readonly createHash: (algorithm: "sha256") => Hash;
};

interface Color {
  readonly token: string;
  readonly hex: string;
}
interface Tint {
  readonly shift: number;
  readonly saturation: number;
  readonly lightness: number;
}
const SCRIPT = new URL("../../../../scripts/make-icons.cjs", import.meta.url);
const script = createRequire(import.meta.url)("../../../../scripts/make-icons.cjs") as {
  readonly TOKENS: Readonly<Record<string, Color>>;
  readonly WATER: { readonly token: string; readonly css: string };
  readonly PIGMENT: { readonly id: string; readonly hue: number };
  readonly CELL: {
    readonly core: Readonly<Record<string, unknown>>;
    readonly light: number;
    readonly shadow: unknown;
    readonly membrane: unknown;
    readonly tints: Readonly<Record<string, Tint>>;
  };
  readonly tint: (hue: number, tint: Tint) => string;
  readonly FILES: readonly (readonly [string, number, boolean])[];
  readonly icons: () => Readonly<
    Record<string, { readonly size?: number; readonly raw?: Bytes; readonly text?: string }>
  >;
};

const published = (name: string) => new URL(`../../public/icons/${name}`, import.meta.url);

/** Les points d'un PNG du dépôt : sa taille, et ses lignes filtrées, une fois décompressées. */
function pixels(file: Bytes): { size: number; raw: Bytes } {
  let at = 8;
  let size = 0;
  const data: Bytes[] = [];
  while (at < file.length) {
    const length = file.readUInt32BE(at);
    const type = file.subarray(at + 4, at + 8).toString("ascii");
    const body = file.subarray(at + 8, at + 8 + length);
    if (type === "IHDR") size = body.readUInt32BE(0);
    if (type === "IDAT") data.push(body);
    at += length + 12;
  }
  return { size, raw: inflateSync(concat(data)) };
}

/** La valeur d'un jeton dans `tokens.css`, ou null. */
function token(name: string): string | null {
  const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");
  const escaped = name.replace(/[-]/g, "\\-");
  return new RegExp(`${escaped}:\\s*([^;]+);`).exec(css)?.[1]?.trim() ?? null;
}

/**
 * L'empreinte des icônes publiées : les points de chaque PNG, une fois décompressés, puis le texte
 * d'`icon.svg`.
 */
function fingerprint(): string {
  const hash = createHash("sha256");
  for (const [name] of script.FILES)
    hash.update(name).update(pixels(readFileSync(published(name))).raw);
  return hash
    .update("icon.svg")
    .update(readFileSync(published("icon.svg")))
    .digest("hex");
}

/**
 * Les icônes publiées, de la plus ancienne à l'actuelle : le nom de la réserve de l'appareil
 * (`CACHE` de `public/sw.js`) et l'empreinte des icônes servies sous ce nom. Une icône changée
 * s'ajoute en bas, sous un nom neuf ; on ne réécrit jamais une ligne : sinon un téléphone qui a
 * déjà le jeu garderait l'ancienne icône en réserve (charte § 12, ADR 0155).
 */
const RELEASES = [
  // Les icônes de l'Atlas (ADR 0013).
  { cache: "o27-v2", icons: "5350991475fb283dbf88e72b25ef5efc870ae6e0ce6dfa589e19821a6bd70e76" },
  // A2, la cellule et ses rayons (ADR 0155).
  { cache: "o27-v3", icons: "28ea8296bc13117be1dfc28e4f81562d3d1a2c71d9f36c31a687693d790612b1" },
] as const;

/** Une couleur du jeu (un entier, comme PixiJS) écrite comme dans le script. */
const hex = (color: number) => `#${color.toString(16).padStart(6, "0")}`;

describe("les icônes du jeu (ADR 0155)", () => {
  const made = script.icons();

  it("chaque PNG du dépôt a exactement les points que dessine le script", () => {
    expect(script.FILES.length).toBe(4);
    for (const [name, size] of script.FILES) {
      const file = pixels(readFileSync(published(name)));
      const icon = made[name];
      expect(file.size, name).toBe(size);
      expect(icon?.raw !== undefined && file.raw.equals(icon.raw), name).toBe(true);
    }
  });

  it("l'icône de l'onglet (icon.svg) est exactement celle que fabrique le script", () => {
    expect(readFileSync(published("icon.svg"), "utf8") === made["icon.svg"]?.text).toBe(true);
  });

  it("l'onglet porte 24 rayons, choix du propriétaire du 22/12/2026", () => {
    const svg = made["icon.svg"]?.text ?? "";
    const rays = /<path d="([^"]*)" fill="none" stroke="#f1ebdd" stroke-width="1.6"/.exec(svg);
    expect(rays?.[1]?.match(/M/g)?.length).toBe(24);
  });

  it("le script n'écrit aucun code #… : il lit les jetons de tokens.css (G-59)", () => {
    expect(readFileSync(SCRIPT, "utf8").match(/#[0-9a-f]{3,8}\b/gi) ?? []).toEqual([]);
    for (const color of Object.values(script.TOKENS)) {
      expect(token(color.token), color.token).toBe(color.hex);
    }
    expect(token(script.WATER.token)).toBe(script.WATER.css);
  });

  it("la cellule a la teinte du pigment violet du nuancier (ADR 0075)", () => {
    expect(script.PIGMENT.id).toBe("violet");
    expect(PIGMENT_HUES[script.PIGMENT.id as PigmentId]).toBe(script.PIGMENT.hue);
  });

  it("les constantes recopiées de la cellule sont celles du jeu (CORE, LIGHT, SHADOW, MEMBRANE_WAVES)", () => {
    const core: Readonly<Record<string, unknown>> = CORE;
    expect(Object.keys(script.CELL.core).length).toBeGreaterThan(0);
    for (const [name, value] of Object.entries(script.CELL.core)) {
      expect(value, name).toEqual(core[name]);
    }
    expect(script.CELL.light).toBe(LIGHT);
    expect(script.CELL.shadow).toEqual(SHADOW);
    expect(script.CELL.membrane).toEqual(MEMBRANE_WAVES);
  });

  it("les trois teintes recopiées de la cellule sont celles du jeu (CELL_TINTS)", () => {
    expect(script.CELL.tints).toEqual(CELL_TINTS);
    for (const [name, tint] of Object.entries(CELL_TINTS)) {
      expect(script.tint(script.PIGMENT.hue, tint), name).toBe(
        hex(cellTint(script.PIGMENT.hue, tint)),
      );
    }
  });

  it("une icône changée a un nouveau nom de réserve dans sw.js (charte § 12)", () => {
    const worker = readFileSync(new URL("../../public/sw.js", import.meta.url), "utf8");
    const current = RELEASES[RELEASES.length - 1];
    expect(new Set(RELEASES.map((release) => release.cache)).size).toBe(RELEASES.length);
    expect(new Set(RELEASES.map((release) => release.icons)).size).toBe(RELEASES.length);
    expect(fingerprint(), "icônes changées : ajouter une ligne à RELEASES, nom neuf").toBe(
      current?.icons,
    );
    expect(/const CACHE = "([^"]+)";/.exec(worker)?.[1]).toBe(current?.cache);
  });
});
