import { PIGMENT_HUES, PIGMENT_IDS } from "@o27/data";
import type { Order } from "@o27/data";
import { afterEach, describe, expect, it } from "vitest";
import { countGesturesOn, pendingGestures } from "./gestures";
import {
  PIGMENT_TOKEN,
  nearestPigment,
  pigmentGestures,
  swatchColor,
  swatchEdge,
  takePigment,
  washColor,
} from "./pigment";

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const tokensCss = disk.readFileSync(new URL("../theme/tokens.css", import.meta.url), "utf8");

/** Un faux stockage, pour lire les gestes comptés. */
function shelf(): Pick<Storage, "getItem" | "setItem"> {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
  };
}

afterEach(() => {
  countGesturesOn(null);
});

describe("le nuancier de la cellule (ADR 0075)", () => {
  it("propose le pigment le plus proche de la teinte que la cellule a déjà", () => {
    for (const id of PIGMENT_IDS) expect(nearestPigment(PIGMENT_HUES[id])).toBe(id);
    expect(nearestPigment(0)).toBe("madder");
    expect(nearestPigment(359)).toBe("madder");
    expect(nearestPigment(170)).toBe("verdigris");
    expect(nearestPigment(230)).toBe("cobalt");
  });

  it("propose toujours un pigment, quelle que soit la teinte", () => {
    for (let hue = 0; hue < 360; hue += 1) expect(PIGMENT_IDS).toContain(nearestPigment(hue));
  });

  it("prend ses couleurs dans les jetons, de la teinte du pigment", () => {
    expect(swatchColor("cobalt")).toBe("var(--pigment-cobalt)");
    expect(swatchEdge("sapGreen")).toBe("var(--pigment-sap-green-edge)");
    expect(washColor("madder")).toBe("var(--pigment-madder-wash)");
    for (const id of PIGMENT_IDS) {
      for (const suffix of ["", "-edge", "-wash"]) {
        const token = new RegExp(`${PIGMENT_TOKEN[id]}${suffix}: hsl\\((\\d+) `).exec(tokensCss);
        expect(token?.[1], `${PIGMENT_TOKEN[id]}${suffix}`).toBe(String(PIGMENT_HUES[id]));
      }
    }
  });

  it("compte le pigment gardé, choisi ou changé, et le pigment pris", () => {
    const born = { birth: true, suggested: "ochre" } as const;
    expect(pigmentGestures("ochre", born)).toEqual(["pigKept", "pigOchre"]);
    expect(pigmentGestures("cobalt", born)).toEqual(["pigBorn", "pigCobalt"]);
    const later = { birth: false, current: "ochre" } as const;
    expect(pigmentGestures("violet", later)).toEqual(["pigChanged", "pigViolet"]);
    expect(pigmentGestures("violet", { birth: false, current: null })).toEqual([
      "pigChanged",
      "pigViolet",
    ]);
    // Retoucher le pigment déjà porté n'est pas un changement.
    expect(pigmentGestures("ochre", later)).toEqual([]);
  });

  it("envoie l'ordre et compte les gestes ; rien pour le pigment déjà porté", () => {
    const storage = shelf();
    countGesturesOn(storage);
    const sent: Order[] = [];
    const send = (order: Order): void => {
      sent.push(order);
    };
    takePigment(send, "cobalt", { birth: true, suggested: "cobalt" });
    expect(sent).toEqual([{ type: "choosePigment", pigment: "cobalt" }]);
    expect(pendingGestures(storage)).toEqual({ pigKept: 1, pigCobalt: 1 });
    takePigment(send, "cobalt", { birth: false, current: "cobalt" });
    expect(sent).toHaveLength(1);
    takePigment(send, "violet", { birth: false, current: "cobalt" });
    expect(sent).toEqual([
      { type: "choosePigment", pigment: "cobalt" },
      { type: "choosePigment", pigment: "violet" },
    ]);
    expect(pendingGestures(storage)).toEqual({
      pigKept: 1,
      pigCobalt: 1,
      pigChanged: 1,
      pigViolet: 1,
    });
  });
});
