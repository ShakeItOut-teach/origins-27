// La terre ferme (ADR 0115, décision 5) : les événements y rapportent plus, sous un nom de terre.
import { describe, expect, it } from "vitest";
import { BALANCE, BalanceSchema, ZONE_EVENT_KEYS, ZONE_EVENT_KINDS, en, fr } from "./index";

describe("les événements sur la terre ferme", () => {
  it("rapportent plus que sous la mer : le pourcentage est borné par le schéma", () => {
    expect(BALANCE.events.land.gainPercent).toBe(200);
    const at = (gainPercent: number) => ({
      ...BALANCE,
      events: { ...BALANCE.events, land: { gainPercent } },
    });
    expect(BalanceSchema.safeParse(at(101)).success).toBe(true);
    expect(BalanceSchema.safeParse(at(400)).success).toBe(true);
    // Rien de plus sur la terre ferme, ou moins : ce ne serait plus la décision du propriétaire.
    expect(BalanceSchema.safeParse(at(100)).success).toBe(false);
    expect(BalanceSchema.safeParse(at(401)).success).toBe(false);
    expect(BalanceSchema.safeParse(at(150.5)).success).toBe(false);
  });

  it("chaque événement a son nom et son texte de terre, en français et en anglais, sans chiffre", () => {
    const names = new Set<string>();
    for (const kind of ZONE_EVENT_KINDS) {
      const { sea, land } = ZONE_EVENT_KEYS[kind];
      expect(sea).toEqual({ name: `event.${kind}.name`, text: `event.${kind}.text` });
      for (const texts of [fr, en]) {
        expect(texts[land.name]).not.toBe(texts[sea.name]);
        expect(texts[land.text]).not.toBe(texts[sea.text]);
        // Aucun chiffre d'équilibrage écrit dans un texte (B-24).
        expect(texts[land.text]).not.toMatch(/\d/);
      }
      names.add(fr[land.name]);
    }
    expect([...names]).toEqual([
      "Éruption volcanique",
      "Prairie en fleur",
      "Grand prédateur",
      "Nuée de cendres",
    ]);
  });
});
