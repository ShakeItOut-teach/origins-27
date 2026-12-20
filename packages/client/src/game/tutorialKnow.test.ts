import { HERO_IDS, TUTORIAL_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { factIcons, legendOf } from "./facts";
import { translate } from "./text";
import { KNOW_WORDS, knowFacts } from "./tutorialKnow";

/** « À savoir » en icônes et en chiffres (G-60, ADR 0147). */
describe("ce qu'il faut savoir, à l'arrivée", () => {
  it("le toucher : une icône, et le sucre qu'il rapporte, en chiffres", () => {
    const [tap] = knowFacts("Harvest", "fr");
    expect(tap?.parts.map((part) => part.text ?? "")).toEqual(["", "+0,1"]);
    expect(knowFacts("Harvest", "en")[0]?.parts[1]?.text).toBe("+0.1");
  });

  it("les héros : combien il y en a, une place en attaque, une en défense", () => {
    const [count, slots] = knowFacts("Heroes", "fr");
    expect(count?.parts[0]?.text).toBe(String(HERO_IDS.length));
    expect(slots?.parts.map((part) => part.text)).toEqual(["1", "1"]);
  });

  it("chaque fait a sa phrase entière pour le lecteur d'écran", () => {
    for (const id of TUTORIAL_IDS) {
      for (const fact of knowFacts(id, "fr")) expect(fact.label).not.toMatch(/\{|\}/u);
    }
  });

  it("la légende dit chaque icône par un mot, celui d’« À savoir » quand il en a un", () => {
    const icons = TUTORIAL_IDS.flatMap((id) => factIcons(knowFacts(id, "fr")));
    const entries = legendOf("fr", icons, undefined, KNOW_WORDS);
    expect(entries.map((entry) => entry.id)).toEqual([
      "heroes",
      "attack",
      "defense",
      "tap",
      "sugar",
      "build",
    ]);
    for (const entry of entries) expect(entry.text).not.toMatch(/^[a-z]+\./u);
    expect(entries.find((entry) => entry.id === "attack")?.text).toBe(
      translate("fr", "know.legendAttack"),
    );
  });

  it("un tuto sans faits n'a que sa phrase", () => {
    expect(knowFacts("Spy", "fr")).toEqual([]);
  });
});
