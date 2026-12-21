import { describe, expect, it } from "vitest";

/** Le dossier des décisions, tel qu'il est écrit (le client n'a pas les types de Node). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => { readdirSync: (path: URL) => string[] };
    };
  }
).process.getBuiltinModule("node:fs");

describe("les décisions d'architecture (docs/adr, C-15)", () => {
  it("deux ADR ne portent jamais le même numéro : un renvoi « ADR 0137 » vise un seul texte", () => {
    const byNumber = new Map<string, string[]>();
    for (const name of disk.readdirSync(new URL("../../../docs/adr/", import.meta.url))) {
      const number = /^(\d{4})-/.exec(name)?.[1];
      if (number !== undefined) byNumber.set(number, [...(byNumber.get(number) ?? []), name]);
    }
    expect(byNumber.size).toBeGreaterThan(100);
    expect([...byNumber.values()].filter((names) => names.length > 1)).toEqual([]);
  });
});
