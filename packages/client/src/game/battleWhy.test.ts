import { DAY_MS, createPlayer, partyOf, takeLosses } from "@o27/core";
import type { Battle, PlayerState, Report } from "@o27/core";
import { describe, expect, it } from "vitest";
import { battleFacing } from "./battleReport";
import type { BattleNames } from "./battleReport";
import { battleRules, battleWhy, whyIcons } from "./battleWhy";
import type { Why } from "./battleWhy";
import { legendOf, line } from "./facts";
import type { Fact } from "./facts";
import type { BattleReport } from "./reportText";
import type { Lang } from "./text";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS;
const NBSP = "\u00A0";
const NUMBER = /^[+−]?[\d\s\u00A0\u202F.,×=–]*(\u00A0?%)?$/;

const held: Battle = {
  mine: "defender",
  attacker: {
    troops: [{ troop: "hunter", count: 4, each: 12, strong: false, lost: 2 }],
    lines: [],
    total: 48,
    lossPercent: 30,
  },
  defender: {
    troops: [{ troop: "carrier", count: 3, each: 4, strong: false, lost: 1 }],
    lines: [
      { key: "wall", value: 31, percent: 0, level: 3 },
      { key: "defenseBonus", value: 4, percent: 4 },
      { key: "reinforcements", value: 7, percent: 0, name: "Limulus" },
    ],
    total: 54,
    lossPercent: 20,
  },
  attackerWon: false,
  kind: null,
};

const lost: Battle = {
  mine: "attacker",
  attacker: {
    troops: [{ troop: "hunter", count: 3, each: 9, strong: true, lost: 2 }],
    lines: [],
    total: 27,
    lossPercent: 60,
  },
  defender: {
    troops: [],
    lines: [{ key: "guard", value: 40, percent: 0 }],
    total: 40,
    lossPercent: null,
  },
  attackerWon: false,
  kind: "aggressive",
};

function state(): PlayerState {
  return createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
}

function report(kind: Report["kind"], battle: Battle): BattleReport {
  const base = { at: NOW - 60_000, who: "o:12", sugar: 0, bricks: 0, proteins: 0, lost: 0 };
  return { ...base, kind, won: true, troops: 0, battle };
}

function why(kind: Report["kind"], battle: Battle, lang: Lang = "fr", names?: BattleNames): Why {
  const kept = report(kind, battle);
  return battleWhy(lang, state(), kept, battleFacing(lang, state(), kept, names).camps);
}

const even = (text = ""): string => text.replaceAll(/[\u00A0\u202F]/g, " ");
const facts = (told: Why): Fact[] => [
  told.gap,
  ...told.tips,
  ...told.camps.flatMap((camp) => [camp.title, ...camp.facts]),
];
const labels = (told: Why): string =>
  facts(told)
    .map((fact) => fact.label)
    .join(" ");

describe("comprendre le résultat", () => {
  it("à l'écran, rien que des icônes, des chiffres et des noms ; la phrase pour la voix (G-60)", () => {
    for (const lang of ["fr", "en"] as const) {
      for (const fact of [
        ...facts(why("defense", held, lang)),
        ...facts(why("raid", lost, lang)),
      ]) {
        expect(fact.label.length).toBeGreaterThan(0);
        for (const part of fact.parts)
          if (part.text !== undefined) expect(part.text).toMatch(NUMBER);
      }
    }
    expect("Sa défense : 18").not.toMatch(NUMBER);
  });

  it("chaque cellule fille montre son calcul, et le bon type se voit", () => {
    const own = why("raid", lost).camps[0]?.facts[0];
    expect(own?.parts).toEqual([
      { icon: { kind: "troop", id: "hunter" } },
      { icon: line("strong"), text: "×2" },
      { text: "3 × 9 = 27" },
    ]);
    const plain: Battle = { ...lost, attacker: { ...lost.attacker, troops: held.attacker.troops } };
    expect(why("raid", plain).camps[0]?.facts[0]?.parts).toEqual([
      { icon: { kind: "troop", id: "hunter" }, text: "4 × 12 = 48" },
    ]);
    expect(own?.label).toContain("Du bon type");
  });

  it("la Paroi dit son niveau, à l'écran et à la voix ; au niveau 0, la membrane seule", () => {
    const wall = why("defense", held).camps[1]?.facts[1];
    expect(wall?.parts[0]).toEqual({ icon: { kind: "wall" }, level: 3 });
    expect(wall?.label).toContain(`Paroi niveau 3 et membrane${NBSP}: +31`);
    const bare: Battle = {
      ...held,
      defender: { ...held.defender, lines: [{ key: "wall", value: 1, percent: 0, level: 0 }] },
    };
    expect(labels(why("defense", bare))).toContain("Membrane seule");
    const before: Battle = {
      ...held,
      defender: { ...held.defender, lines: [{ key: "wall", value: 1, percent: 0 }] },
    };
    expect(labels(why("defense", before))).toContain("Membrane et Paroi");
    expect(labels(why("defense", before))).not.toMatch(/niveau/);
  });

  it("ce qui a décidé porte la clé, chez vous seulement, et seulement si c'était perdu sans", () => {
    const keyed = (told: Why): string[] =>
      told.camps.flatMap((camp) =>
        camp.facts.flatMap((fact) =>
          fact.parts.some((part) => part.icon?.kind === "line" && part.icon.name === "key")
            ? [camp.id + ":" + fact.label]
            : [],
        ),
      );
    const told = keyed(why("defense", held));
    expect(told).toHaveLength(1);
    expect(told[0]).toMatch(/^defender:Paroi/);
    expect(told[0]).toContain("+31. Sans cela, c’était perdu.");
    const easy: Battle = { ...held, attacker: { ...held.attacker, total: 5 } };
    expect(keyed(why("defense", easy))).toEqual([]);
    expect(keyed(why("raid", lost))).toEqual([]);
  });

  it("un bonus de valeur 0 ne donne pas la clé à la seule force du camp", () => {
    const rounded: Battle = {
      ...held,
      attacker: { ...held.attacker, total: 10 },
      defender: {
        ...held.defender,
        lines: [{ key: "defenseBonus", value: 0, percent: 4 }],
        total: 12,
      },
    };
    const told = why("defense", rounded);
    expect(labels(told)).not.toContain("Sans cela, c’était perdu.");
    expect(even(labels(told))).toContain("Bonus de défense (+4 %) : 0.");
  });

  it("les renforts portent le nom de l'allié", () => {
    const told = why("defense", held).camps[1]?.facts ?? [];
    const helped = told.find((fact) => fact.parts.some((part) => part.name === "Limulus"));
    expect(helped?.label).toContain("Renforts de Limulus");
  });

  it("une attaque perdue : l'écart en moins, et ce qui aurait suffi, sans parler de chance", () => {
    const told = why("raid", lost);
    expect(told.gap.parts).toEqual([{ icon: line("gap"), text: "−14" }]);
    expect(told.tips[0]?.label).toMatch(/de plus, vous l’emportiez\./);
    expect(told.tips[0]?.parts.at(-1)).toEqual({
      icon: { kind: "troop", id: "hunter" },
      text: "+2",
    });
    expect(labels(told)).not.toMatch(/chance|hasard/i);
  });

  it("la bulle d'une chasse compte ses 100 %, celle d'une attaque ses 25 %", () => {
    const close: Battle = { ...lost, defender: { ...lost.defender, total: 50 } };
    const bubble = (told: Why): (string | undefined)[] =>
      told.tips.flatMap((tip) =>
        tip.parts
          .filter((part) => part.icon?.kind === "line" && part.icon.name === "strike")
          .map((part) => part.text),
      );
    expect(bubble(why("hunt", close))).toEqual([`+100${NBSP}%`]);
    expect(bubble(why("raid", close))).toEqual([]);
  });

  it("le conseil d'une seule cellule est au singulier, en attaque comme en défense", () => {
    const close: Battle = { ...lost, defender: { ...lost.defender, total: 35 } };
    const taken: Battle = {
      ...held,
      attacker: { ...held.attacker, total: 52 },
      defender: {
        ...held.defender,
        lines: held.defender.lines.filter((entry) => entry.key !== "defenseBonus"),
        total: 50,
      },
      attackerWon: true,
    };
    expect(even(why("raid", close).tips[0]?.label)).toBe(
      "Avec une cellule « Phagocyte » de plus, vous l’emportiez.",
    );
    expect(even(why("defense", taken).tips[0]?.label)).toBe(
      "Avec une cellule « Noctiluque » de plus à la maison, la défense tenait.",
    );
    expect(why("raid", close, "en").tips[0]?.label).toMatch(/^With one more .* cell/);
    expect(why("defense", taken, "en").tips[0]?.label).toMatch(/^With one more .* cell at home/);
  });

  it("une défense perdue sans cellule à la maison conseille des cellules ou une Paroi plus haute", () => {
    const empty: Battle = {
      ...held,
      attackerWon: true,
      defender: {
        ...held.defender,
        troops: [],
        lines: [{ key: "wall", value: 31, percent: 0, level: 3 }],
        total: 31,
      },
    };
    expect(why("defense", empty).tips).toEqual([
      {
        label: "Il fallait des cellules filles à la maison, ou une Paroi plus haute.",
        parts: [{ icon: line("gap") }, { icon: line("cells") }, { icon: { kind: "wall" } }],
      },
    ]);
  });

  it("un malus garde son signe, à l'écran et à la voix", () => {
    const weak: Battle = {
      ...held,
      defender: {
        ...held.defender,
        lines: [
          { key: "wall", value: 31, percent: 0, level: 3 },
          { key: "defenseBonus", value: -6, percent: -12 },
        ],
      },
    };
    const slow: Battle = {
      ...lost,
      defender: {
        ...lost.defender,
        lines: [
          { key: "guard", value: 40, percent: 0 },
          { key: "attackBonus", value: 4, percent: -10 },
        ],
      },
    };
    const human: Battle = {
      ...lost,
      attacker: { ...lost.attacker, lines: [{ key: "attackBonus", value: -2, percent: -5 }] },
    };
    const read = (told: Why, id: "attacker" | "defender"): Fact | undefined =>
      told.camps
        .find((camp) => camp.id === id)
        ?.facts.find((fact) => /malus|bonus|penalty/i.test(fact.label));
    const shown = read(why("defense", weak), "defender");
    expect(even(shown?.label)).toBe("Bonus de défense (−12 %) : −6.");
    expect(shown?.parts.map((part) => even(part.text))).toEqual(["", "−12 %", "−6"]);
    expect(even(read(why("defense", weak, "en"), "defender")?.label)).toBe(
      "Defence bonus (−12%): −6.",
    );
    expect(even(read(why("raid", slow), "defender")?.label)).toBe(
      "Votre malus d’attaque la renforce (−10 %) : +4.",
    );
    expect(even(read(why("raid", slow, "en"), "defender")?.label)).toMatch(
      /penalty strengthens it \(−10%\)/,
    );
    expect(even(read(why("raid", human), "attacker")?.label)).toContain("(−5 %)");
  });

  it("un bonus se lit toujours avec son plus, et la garde affaiblie avec son moins", () => {
    const helped: Battle = {
      ...lost,
      defender: {
        ...lost.defender,
        lines: [
          { key: "guard", value: 60, percent: 0 },
          { key: "weakened", value: -18, percent: -30 },
          { key: "attackBonus", value: -2, percent: 5 },
        ],
      },
    };
    expect(even(labels(why("raid", helped)))).toContain("l’affaiblissent (+5 %)");
    expect(even(labels(why("raid", helped)))).toContain("(−30 %)");
    expect(even(labels(why("defense", held)))).toContain("Bonus de défense (+4 %)");
  });

  it("une chasse dit la force de la proie, jamais la garde de l'organisme", () => {
    expect(labels(why("hunt", lost))).toContain(`Force de la proie${NBSP}: 40.`);
    expect(labels(why("hunt", lost))).not.toContain("Garde de l’organisme");
    expect(labels(why("raid", lost))).toContain(`Garde de l’organisme${NBSP}: 40.`);
  });

  it("un combat entre deux autres, ou une escorte : ni « votre », ni conseil", () => {
    const names = { attacker: "Ragophe", defender: "Limule", title: "" };
    for (const told of [why("defense", held, "fr", names), why("escort", held)]) {
      expect(told.tips).toEqual([]);
      expect(told.gap.parts).toEqual([{ icon: line("gap"), text: "6" }]);
      expect(told.gap.label).toBe(`Écart entre les deux forces${NBSP}: 6.`);
    }
    expect(why("escort", { ...held, attackerWon: true }).tips).toEqual([]);
  });

  it("la légende nomme chaque icône de l'explication, une fois", () => {
    const ids = legendOf("fr", whyIcons(why("defense", held))).map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(expect.arrayContaining(["wall", "gap", "key", "ally", "level"]));
    expect(ids).not.toContain("spy");
  });
});

describe("ce qu'un pouvoir a épargné", () => {
  function raidWith(spared: number, mine: Battle["mine"] = "attacker"): Battle {
    const gone = takeLosses({ ...partyOf(), hunter: 10 }, 30, true).hunter - spared;
    return {
      mine,
      attacker: {
        troops: [{ troop: "hunter", count: 10, each: 12, strong: false, lost: gone }],
        lines: [],
        total: 120,
        lossPercent: 30,
      },
      defender: { troops: [], lines: [], total: 50, lossPercent: null },
      attackerWon: true,
      kind: null,
    };
  }
  const spared = (battle: Battle, kind: Report["kind"] = "raid"): (string | undefined)[] =>
    why(kind, battle).camps.flatMap((camp) =>
      camp.facts.flatMap((fact) =>
        fact.parts
          .filter((part) => part.icon?.kind === "line" && part.icon.name === "spared")
          .map((part) => part.text),
      ),
    );

  it("se dit chez vous, jamais sans pouvoir, jamais pour l'autre camp", () => {
    expect(spared(raidWith(2))).toEqual(["2"]);
    expect(spared(raidWith(0))).toEqual([]);
    expect(spared(raidWith(2, "defender"), "defense")).toEqual([]);
  });
});

describe("les règles que dit la légende", () => {
  it("la règle d'une chasse dit que la force de la proie compte déjà vos bonus d'attaque, ceux du héros seulement s'il menait", () => {
    expect(battleRules("fr", report("hunt", lost))[0]).toMatch(
      /compte déjà vos bonus d’attaque, ceux de votre héros compris s’il menait la chasse\.$/,
    );
    expect(battleRules("en", report("hunt", lost))[0]).toMatch(
      /already counts your attack bonuses, your hero’s included if it led the hunt\.$/,
    );
  });

  it("le rapport d'un Léviathan dit qu'un seul par jour apprend, jamais une défaite (T1-H60)", () => {
    const chased = { ...report("hunt", lost), who: "e:4:4:1" };
    const told = [report("leviathan", held), chased];
    for (const one of told) {
      expect(battleRules("fr", one).join()).toMatch(/Un seul géant .* Une défaite n’en donne pas/);
      expect(battleRules("en", one).join()).toMatch(/Only one giant .* A defeat gives none/);
    }
    expect(battleRules("fr", report("raid", lost)).join()).not.toContain("géant");
  });

  it("une défense qui a appris au héros dit la règle de la première défense du jour (T1-H8)", () => {
    const trained = { hero: "heros-limule", experience: 30, level: 1, from: 1 } as const;
    const told = (lang: Lang, kind: Report["kind"], battle: Battle): string[] =>
      battleRules(lang, { ...report(kind, battle), trained });
    expect(told("fr", "defense", held)).toEqual([
      ...battleRules("fr", report("defense", held)),
      expect.stringContaining("seule la première défense compte"),
    ]);
    expect(told("en", "defense", held).at(-1)).toContain("only the first defence counts");
    const simulated = { ...held, attacker: { ...held.attacker, lossPercent: null } };
    expect(told("fr", "defense", simulated).join()).not.toContain("première défense");
    expect(told("fr", "raid", lost).join()).not.toContain("première défense");
  });

  it("une chasse et le Léviathan ont leurs règles, pas celles d'une attaque", () => {
    expect(battleRules("fr", report("hunt", lost))).toEqual([expect.stringMatching(/^Une chasse/)]);
    expect(battleRules("fr", report("leviathan", held))[0]).toMatch(/repousse, sans perte/);
    expect(battleRules("fr", report("raid", lost))).toHaveLength(2);
    expect(battleRules("fr", report("defense", held))).toHaveLength(1);
  });
});
