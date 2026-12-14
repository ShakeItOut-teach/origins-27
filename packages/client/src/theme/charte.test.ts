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

describe("la charte dans le code du client (docs/identite/charte.md, partie 13)", () => {
  it("G-35 : aucun texte abîmé par un double encodage (« Ã© », « â€“ », « Â· »)", () => {
    const broken = files
      .filter(({ text }) => /Ã[\u0080-¿]|Â[\u0080-¿]|â€|â˜/.test(text))
      .map(({ path }) => path);
    expect(broken).toEqual([]);
  });
});
