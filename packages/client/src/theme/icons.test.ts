import { PIGMENT_HUES } from "@o27/data";
import type { PigmentId } from "@o27/data";
import { describe, expect, it } from "vitest";

// Les icônes du jeu (écran d'accueil, lancement, onglet) sont fabriquées par
// `scripts/make-icons.cjs` (charte § 12, ADR 0155) : on ne les retouche jamais à la main, et leurs
// couleurs sont celles des jetons (ADR 0118).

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

interface Color {
  readonly token: string;
  readonly hex: string;
}
const script = createRequire(import.meta.url)("../../../../scripts/make-icons.cjs") as {
  readonly TOKENS: Readonly<Record<string, Color>>;
  readonly WATER: { readonly token: string; readonly css: string };
  readonly PIGMENT: { readonly id: string; readonly hue: number };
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

  it("ses couleurs sont celles des jetons de tokens.css (G-59)", () => {
    for (const color of Object.values(script.TOKENS)) {
      expect(token(color.token), color.token).toBe(color.hex);
    }
    expect(token(script.WATER.token)).toBe(script.WATER.css);
  });

  it("la cellule a la teinte d'un pigment du nuancier (ADR 0075)", () => {
    expect(PIGMENT_HUES[script.PIGMENT.id as PigmentId]).toBe(script.PIGMENT.hue);
  });
});
