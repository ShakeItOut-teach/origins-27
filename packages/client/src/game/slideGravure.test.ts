import { ORGANELLE_IDS, RETIRED_ORGANELLES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { gravureUrl } from "./slideGravure";

/** Les fichiers du dossier public (le client n'a pas les types de Node). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        existsSync: (path: URL) => boolean;
        statSync: (path: URL) => { size: number };
      };
    };
  }
).process.getBuiltinModule("node:fs");
const pub = new URL("../../public/", import.meta.url);

describe("les gravures des organites (ADR 0134)", () => {
  it("chaque organite a sa gravure, petite, servie à part du paquet", () => {
    for (const id of ORGANELLE_IDS.filter((one) => !RETIRED_ORGANELLES.includes(one))) {
      const url = gravureUrl(id);
      expect(url).toMatch(/^\/organites\/organite-[a-z]+\.webp$/);
      const file = new URL(`.${url}`, pub);
      expect(disk.existsSync(file), id).toBe(true);
      // Réduites à 192 points : une gravure pèse moins de 24 Ko.
      expect(disk.statSync(file).size, id).toBeLessThan(24 * 1024);
    }
  });

  it("l'Emballeur et l'Estomac, retirés, n'ont plus de gravure (ADR 0135)", () => {
    for (const id of RETIRED_ORGANELLES) {
      expect(disk.existsSync(new URL(`.${gravureUrl(id)}`, pub)), id).toBe(false);
    }
  });
});
