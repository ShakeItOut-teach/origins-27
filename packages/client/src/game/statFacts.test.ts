import { BALANCE, STAT_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { geneEffectFact } from "./geneFacts";
import { STAT_ICONS, bonusFact, statFact, statParts } from "./statFacts";

/** Les effets en icônes (G-60, G-04) : une combinaison d'icônes par effet, jamais deux pareilles. */
describe("les effets en icônes", () => {
  it("chaque effet a ses icônes, et deux effets ne se ressemblent jamais", () => {
    const drawn = STAT_IDS.map((stat) => STAT_ICONS[stat].join("+"));
    for (const one of drawn) expect(one.length).toBeGreaterThan(0);
    expect(new Set(drawn).size).toBe(STAT_IDS.length);
  });

  it("un effet montre ses icônes puis son chiffre ; la phrase reste pour les lecteurs d'écran", () => {
    expect(statParts("buildTime")).toEqual([
      { icon: { kind: "line", name: "build" } },
      { icon: { kind: "line", name: "time" } },
    ]);
    const fact = statFact("Durée des chantiers −5 %", "buildTime", "−5 %");
    expect(fact.label).toBe("Durée des chantiers −5 %");
    expect(fact.parts.at(-1)).toEqual({ text: "−5 %" });
  });

  it("un bonus se dit pareil pour un gène et pour un héros", () => {
    const { stat, percent } = BALANCE.mutations.armorPlates;
    expect(geneEffectFact("fr", "armorPlates")).toEqual(bonusFact("fr", stat, percent));
    expect(bonusFact("fr", "attack", 12).label).toBe("Attaque +12\u00A0%");
    expect(geneEffectFact("en", "thrift").label).toBe("Build cost −10%");
  });

  it("au niveau suivant, le chiffre d'après suit la flèche", () => {
    const fact = statFact("Attaque : +12 % → +24 %", "attack", "+12 %", "+24 %");
    expect(fact.parts).toEqual([
      { icon: { kind: "line", name: "attack" } },
      { text: "+12 %" },
      { icon: { kind: "line", name: "then" }, text: "+24 %" },
    ]);
  });
});
