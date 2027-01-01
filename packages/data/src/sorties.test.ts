import { describe, expect, it } from "vitest";
import { BALANCE, MARCH_PLACES, OrderSchema, en, fr } from "./index";

const valid = (order: unknown): boolean => OrderSchema.safeParse(order).success;

const TARGETS = {
  cancelExpedition: ["3:-4", "d:1:-2:3456", "v:1:-2:3456:2"],
  strikeHunt: ["h:3:-4", "p:1:-2:3456", "e:1:-2:3456"],
  cancelHunt: ["h:3:-4", "p:1:-2:3456", "e:1:-2:3456"],
  strikeRaid: ["r:3:-4", "o:12"],
  cancelRaid: ["r:3:-4", "o:12"],
} as const;

describe("les sorties", () => {
  it("trois places en même temps, et dix cellules filles au moins par marche préréglée", () => {
    expect(BALANCE.sorties).toEqual({ places: 3, marchMinimum: 10 });
    expect(MARCH_PLACES).toBe(BALANCE.sorties.places);
  });

  it("rappeler ou frapper dit de quelle sortie il s'agit ; l'ancien ordre, sans cible, se lit encore", () => {
    const all = Object.values(TARGETS).flat();
    for (const [type, targets] of Object.entries(TARGETS)) {
      expect(valid({ type }), type).toBe(true);
      const own: readonly string[] = targets;
      for (const target of all) {
        expect(valid({ type, target }), `${type} ${target}`).toBe(own.includes(target));
      }
      expect(valid({ type, target: 3 }), type).toBe(false);
      expect(valid({ type, target: `${own[0] ?? ""}999999999` }), type).toBe(false);
      expect(valid({ type, sortie: own[0] }), type).toBe(false);
    }
  });

  it("chaque refus dit le chemin : le nombre de places par un trou, jamais en dur", () => {
    const french: Readonly<Record<string, string>> = fr;
    const english: Readonly<Record<string, string>> = en;
    for (const lang of [french, english]) {
      expect(lang["state.sortiesFull"]).toContain("{n}");
      expect(lang["state.sortiesFull"]).toContain("{t}");
      expect(lang["state.sameTarget"]).toContain("{t}");
      for (const key of ["sortiesFull", "sameTarget"]) {
        expect(lang[`state.${key}`], key).toBeTruthy();
        expect(lang[`state.${key}`], key).not.toMatch(/\d/);
      }
    }
  });
});
