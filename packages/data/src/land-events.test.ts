// La terre ferme (ADR 0115, décision 5) : les événements y rapportent plus, sous un nom de terre.
import { describe, expect, it } from "vitest";
import {
  BALANCE,
  BalanceSchema,
  LAND_WORD_KEYS,
  ZONE_EVENT_KEYS,
  ZONE_EVENT_KINDS,
  en,
  fr,
} from "./index";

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

  it("tout ce qui parle d'un événement a son mot de terre : notes, rapports, coffre, carte, Gazette", () => {
    const sea = [
      "state.anoxic",
      "state.weakened",
      "state.leviathanNear",
      "event.leviathan.struck",
      "event.leviathan.repelled",
      "reports.leviathan.won",
      "reports.leviathan.lost",
      "reports.beast.won",
      "reports.beast.lost",
      "chest.kind.leviathan",
      "label.blooming",
      "battle.line.weakened",
      ...ZONE_EVENT_KINDS.map((kind) => `news.event.${kind}`),
    ];
    expect(Object.keys(LAND_WORD_KEYS).sort()).toEqual([...sea].sort());
    for (const [seaKey, landKey] of Object.entries(LAND_WORD_KEYS)) {
      for (const texts of [fr, en]) {
        const seaText = new Map<string, string>(Object.entries(texts)).get(seaKey) ?? "";
        expect(texts[landKey]).not.toBe(seaText);
        // Les mêmes trous que sous la mer, et aucun chiffre d'équilibrage écrit (B-24).
        expect(texts[landKey].match(/\{\w+\}/g)).toEqual(seaText.match(/\{\w+\}/g));
        expect(texts[landKey].replace(/\{\w+\}/g, "")).not.toMatch(/\d/);
        // Ni la mer, ni ses bêtes : un APEX les lit depuis la terre ferme.
        expect(texts[landKey]).not.toMatch(/Léviathan|Leviathan|oxyg|plancton|plankton|anox/i);
      }
    }
  });

  it("le français garde ses espaces insécables avant « : » et « % »", () => {
    for (const landKey of Object.values(LAND_WORD_KEYS)) {
      expect(fr[landKey]).not.toMatch(/ [:;?%]/);
    }
  });
});
