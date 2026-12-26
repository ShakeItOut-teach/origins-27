import { DAY_MS, createPlayer } from "@o27/core";
import type { Battle, PlayerState, Report } from "@o27/core";
import { describe, expect, it } from "vitest";
import { battleFacing, battleSpoils, facingIcons, ownLosses, trainedFact } from "./battleReport";
import { battleFoe } from "./battleFoe";
import { factIcons, line } from "./facts";
import type { Fact } from "./facts";
import { ownReport } from "./reportText";
import type { BattleReport } from "./reportText";
import { reportsOpening } from "./reports-seen";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS;
const LIMULE = { hero: "heros-limule", level: 3, stars: 1, percent: 4 } as const;
const HELICOPRION = { hero: "heros-helicoprion", level: 2, stars: 0, percent: 6 } as const;

const held: Battle = {
  mine: "defender",
  attacker: {
    troops: [
      { troop: "hunter", count: 4, each: 12, strong: false, lost: 2 },
      { troop: "carrier", count: 9, each: 1, strong: false, lost: 3 },
    ],
    lines: [],
    total: 57,
    lossPercent: 30,
    hero: HELICOPRION,
  },
  defender: {
    troops: [{ troop: "carrier", count: 3, each: 10, strong: false, lost: 0 }],
    lines: [{ key: "wall", value: 30, percent: 0, level: 3 }],
    total: 60,
    lossPercent: 0,
    hero: LIMULE,
  },
  attackerWon: false,
  kind: null,
};

const simulated: Battle = {
  mine: "attacker",
  attacker: {
    troops: [{ troop: "hunter", count: 8, each: 12, strong: false, lost: 1 }],
    lines: [],
    total: 96,
    lossPercent: 10,
  },
  defender: {
    troops: [],
    lines: [{ key: "guard", value: 62, percent: 0 }],
    total: 62,
    lossPercent: null,
  },
  attackerWon: true,
  kind: "soft",
};

function state(reports: readonly Report[] = []): PlayerState {
  return { ...createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 }), reports };
}

function plain(kind: Report["kind"], extra: Partial<Report> = {}): Report {
  const base = { at: NOW - 60_000, who: "o:12", sugar: 0, bricks: 0, proteins: 0, lost: 0 };
  return { ...base, kind, won: true, troops: 0, ...extra };
}

function report(kind: Report["kind"], battle: Battle, extra: Partial<Report> = {}): BattleReport {
  return { ...plain(kind, extra), battle };
}

const texts = (facts: readonly Fact[]): (string | undefined)[] =>
  facts.flatMap((fact) => fact.parts.map((part) => part.text));

describe("les deux camps face à face", () => {
  it("l'attaque est toujours la première, la défense la seconde, et le vôtre se dit", () => {
    const { camps } = battleFacing("fr", state(), report("defense", held));
    expect(camps.map((camp) => [camp.id, camp.role, camp.mine])).toEqual([
      ["attacker", "Attaque", false],
      ["defender", "Défense", true],
    ]);
    expect(camps[1].name).toBe("Vous");
    expect(camps[0].name).not.toBe("");
  });

  it("chaque camp a sa force, son héros, ses cellules filles engagées et perdues", () => {
    const { camps } = battleFacing("fr", state(), report("defense", held));
    expect(texts([camps[0].force, camps[1].force])).toEqual(["57", "60"]);
    expect(camps[0].hero).toMatchObject({ name: "Hélicoprion", level: 2, stars: 0 });
    expect(camps[1].hero).toMatchObject({ name: "Limule", level: 3, stars: 1 });
    expect(texts([camps[1].hero?.bonus ?? { label: "", parts: [] }])).toEqual(["+4\u00A0%"]);
    expect(camps[0].troops.map((entry) => [entry.name, entry.count, entry.lost])).toEqual([
      ["Noctiluque", "9", "−3"],
      ["Phagocyte", "4", "−2"],
    ]);
    expect(texts([camps[0].lost ?? { label: "", parts: [] }])).toEqual(["−5"]);
    expect(camps[0].lost?.label).toBe("5 cellules perdues");
  });

  it("un rapport d'aujourd'hui donne l'apport du héros au dixième ; un d'avant garde son entier (conseil 66)", () => {
    const bonusOf = (part: { readonly hundredths?: number }) => {
      const { hero: held0, ...bare } = held.attacker;
      expect(held0).toBeDefined();
      const hero = { hero: "heros-helicoprion", level: 4, stars: 2, percent: 10, ...part } as const;
      const seen = report("defense", { ...held, attacker: { ...bare, hero } });
      return battleFacing("fr", state(), seen).camps[0].hero?.bonus;
    };
    expect(texts([bonusOf({ hundredths: 1089 }) ?? { label: "", parts: [] }])).toEqual([
      "+10,8\u00A0%",
    ]);
    expect(bonusOf({ hundredths: 1089 })?.label).toContain("10,8");
    expect(texts([bonusOf({}) ?? { label: "", parts: [] }])).toEqual(["+10\u00A0%"]);
    expect(bonusOf({ hundredths: 0 })).toBeNull();
  });

  it("un héros en place qui n'ajoute rien est nommé, sans bonus à l'écran ni dans la légende", () => {
    const idle = { hero: "heros-ichtyosaure", level: 4, stars: 2, percent: 0 } as const;
    const { hero: held0, ...bare } = held.attacker;
    expect(held0).toBeDefined();
    const facing = battleFacing(
      "fr",
      state(),
      report("defense", { ...held, attacker: { ...bare, hero: idle } }),
    );
    expect(facing.camps[0].hero).toMatchObject({ name: "Ichtyosaure", level: 4, bonus: null });
    expect(
      battleFacing("fr", state(), report("defense", { ...held, attacker: bare })).camps[0].hero,
    ).toBeNull();
    expect(
      facingIcons({ ...facing, camps: [{ ...facing.camps[0] }, { ...facing.camps[0] }] }).filter(
        (icon) => icon !== "level" && icon.kind === "line" && icon.name === "attack",
      ),
    ).toHaveLength(2);
  });

  it("aucune perte se dit, sans signe moins ni couleur de perte", () => {
    const { camps } = battleFacing("fr", state(), report("defense", held));
    expect(camps[1].troops[0]).toMatchObject({ lost: "0", hasLost: false });
    expect(camps[1].lost?.label).toBe("Aucune perte.");
    expect(camps.map((camp) => camp.hasLost)).toEqual([true, false]);
  });

  it("un organisme simulé : sa garde en chiffre, ni cellules, ni pertes, ni héros inventés", () => {
    const { camps } = battleFacing("fr", state(), report("raid", simulated));
    expect(texts([camps[1].force])).toEqual(["62"]);
    expect(camps[1]).toMatchObject({ troops: [], lost: null, hero: null });
  });

  it("une chasse nomme le héros qui l'a menée, ou dit qu'elle n'en avait pas (ADR 0190)", () => {
    const chased = (lead: Partial<Battle["attacker"]>) => {
      const battle = { ...simulated, attacker: { ...simulated.attacker, ...lead } };
      return battleFacing("fr", state(), report("hunt", battle, { who: "h:1:2" }));
    };
    const led = chased({ hero: HELICOPRION });
    expect(led.heroes).toBe(true);
    expect(led.camps[0].hero).toMatchObject({ name: "Hélicoprion", level: 2, stars: 0 });
    expect(texts([led.camps[0].hero?.bonus ?? { label: "", parts: [] }])).toEqual(["+6\u00A0%"]);
    expect(led.camps[1]).toMatchObject({ name: "La proie", hero: null });
    const alone = chased({ noHero: true });
    expect(alone.heroes).toBe(true);
    expect(alone.camps[0].hero).toBeNull();
  });

  it("une ancienne chasse, qui n'a pas gardé son héros, n'en parle pas", () => {
    const facing = battleFacing("fr", state(), report("hunt", simulated, { who: "h:1:2" }));
    expect(facing.heroes).toBe(false);
    expect(battleFacing("fr", state(), report("raid", simulated)).heroes).toBe(true);
  });

  it("une escorte : l'allié défend, et aucun camp n'est à vous", () => {
    const { camps } = battleFacing("fr", state(), report("escort", held));
    expect(camps.some((camp) => camp.mine)).toBe(false);
    expect(camps[1].ally).toBe(true);
    expect(camps[0].name).toBe("Un rival");
  });

  it("entre deux autres joueurs, chacun a son nom et aucun camp n'est à vous", () => {
    const names = { attacker: "Ragophe", defender: "Limule", title: "" };
    const { camps } = battleFacing("fr", state(), report("defense", held), names);
    expect(camps.map((camp) => [camp.name, camp.mine])).toEqual([
      ["Ragophe", false],
      ["Limule", false],
    ]);
  });

  it("la légende reçoit chaque icône montrée : force, héros, colonnes, cellules", () => {
    const icons = facingIcons(battleFacing("fr", state(), report("defense", held)));
    for (const icon of ["attack", "defense", "cell", "star", "cells", "fallen"] as const)
      expect(icons).toContainEqual(line(icon));
    expect(icons).toContain("level");
    expect(icons).toContainEqual({ kind: "troop", id: "hunter" });
    const bare = facingIcons(battleFacing("fr", state(), report("hunt", simulated)));
    expect(bare).not.toContain("level");
    expect(bare).not.toContainEqual(line("star"));
  });
});

describe("le bilan du pillage", () => {
  const M = 1_000_000;

  it("gagné : chaque ressource en plus, et ce que la réserve pleine a perdu", () => {
    const won = plain("raid", { sugar: 340 * M, bricks: 120 * M, lost: 5 * M });
    const spoils = battleSpoils("fr", won);
    expect(spoils.said).toBeNull();
    expect(texts(spoils.facts)).toEqual(["+340", "+120", "5"]);
    expect(factIcons(spoils.facts)).toEqual([line("sugar"), line("bricks"), line("full")]);
  });

  it("défense perdue : ce qui a été pris, en moins", () => {
    const taken = battleSpoils("fr", plain("defense", { won: false, sugar: 40 * M }));
    expect(texts(taken.facts)).toEqual(["−40"]);
  });

  it("rien gagné, rien pris : dit en toutes lettres, dans les deux langues", () => {
    expect(battleSpoils("fr", plain("raid", { won: false })).said).toBe("Aucun butin");
    expect(battleSpoils("en", plain("raid", { won: false })).said).toBe("No loot");
    expect(battleSpoils("fr", plain("defense")).said).toBe("Rien n’a été pris");
    expect(battleSpoils("fr", plain("leviathan")).said).toBe("Rien n’a été pris");
  });

  it("toutes les réserves pleines : jamais « aucun butin »", () => {
    const full = battleSpoils("fr", plain("raid", { lost: 4 * M }));
    expect(full.said).toBe("Réserves pleines\u00A0: rien n’est entré");
    expect(texts(full.facts)).toEqual(["4"]);
  });

  it("le Léviathan vaincu : la récompense est dans un coffre, pas « aucun butin »", () => {
    const beast = plain("hunt", { who: "e:1:2:3" });
    expect(battleSpoils("fr", beast).said).toBe("Sa récompense attend dans un coffre");
    expect(battleSpoils("fr", { ...beast, won: false }).said).toBe("Aucun butin");
  });

  it("une escorte dit le sort de l'allié en icônes, la phrase seulement à la voix (G-60)", () => {
    expect(battleSpoils("fr", plain("escort"))).toEqual({
      said: null,
      facts: [
        { label: "Votre allié a tenu.", parts: [{ icon: line("ally") }, { icon: line("won") }] },
      ],
    });
    expect(battleSpoils("fr", plain("escort", { won: false })).facts).toEqual([
      {
        label: "Votre allié a été pillé.",
        parts: [{ icon: line("ally") }, { icon: line("beaten") }],
      },
    ]);
  });
});

describe("ce que le joueur a perdu lui-même", () => {
  it("dit à part pour une escorte ou un rapport sans détail, jamais en double", () => {
    expect(ownLosses("fr", report("raid", simulated, { troops: 1 }))).toBeNull();
    expect(ownLosses("fr", report("escort", held, { troops: 2 }))?.label).toBe(
      "2 cellules perdues",
    );
    expect(texts([ownLosses("fr", plain("hunt")) ?? { label: "", parts: [] }])).toContain("0");
  });
});

describe("qui est en face, et quel rapport s'ouvre", () => {
  it("une proie garde son dessin ; une chasse d'avant, sans détail, n'en invente pas", () => {
    expect(battleFoe(state(), report("hunt", simulated, { who: "h:1:2" })).prey).toBe("soft");
    expect(battleFoe(state(), plain("hunt", { who: "h:1:2" })).prey).toBe("unseen");
    expect(battleFoe(state(), plain("raid")).prey).toBeNull();
    expect(battleFoe(state(), report("escort", held)).camp).toBe("ally");
  });

  it("le Léviathan a le même portrait, qu'il frappe ou qu'on le chasse", () => {
    const who = "e:1:2:3";
    const seen = [
      report("leviathan", held, { who }),
      report("hunt", simulated, { who }),
      plain("leviathan", { who }),
      plain("hunt", { who }),
    ].map((shown) => battleFoe(state(), shown).prey);
    expect(seen).toEqual(["unseen", "unseen", "unseen", "unseen"]);
  });

  it("le rapport que le joueur garde passe avant celui du fil, qui ignore le butin", () => {
    const kept = report("raid", simulated, { sugar: 5 });
    const feed = report("raid", simulated);
    expect(ownReport(state([kept]), feed)).toBe(kept);
    expect(ownReport(state(), feed)).toBeNull();
  });

  it("le dernier vu d'avant la visite est figé à l'ouverture des Récits", () => {
    const opened = reportsOpening({ reading: false, before: 100 }, true, 300);
    expect(opened).toEqual({ reading: true, before: 300 });
    expect(reportsOpening(opened, true, 900)).toBe(opened);
    expect(reportsOpening(reportsOpening(opened, false, 900), true, 900).before).toBe(900);
  });
});

describe("l'expérience du héros dans le rapport (ADR 0173)", () => {
  const gain = { hero: "heros-limule", experience: 316, level: 13, from: 13 } as const;
  const seen = [{ name: "Limule" }, { level: 13 }, { text: "+316" }];

  it("dit qui a appris et combien, même quand le combat est perdu", () => {
    for (const won of [true, false]) {
      const fact = trainedFact("fr", report("defense", held, { won, trained: gain }));
      expect(fact?.parts).toEqual(seen);
    }
  });

  it("montre le niveau d'avant et d'après quand il a monté, chasse comprise", () => {
    for (const kind of ["hunt", "raid", "defense", "leviathan"] as const) {
      const fact = trainedFact("fr", plain(kind, { trained: { ...gain, from: 12 } }));
      const [name, , learned] = seen;
      expect(fact?.parts).toEqual([
        name,
        { level: 12 },
        learned,
        { icon: line("then"), level: 13 },
      ]);
      expect(fact?.label).toMatch(/Niveau 12, puis 13$/);
    }
  });

  it("sans niveau gagné, son niveau et l'expérience, sans le chevron d'une montée (G-04)", () => {
    const fact = trainedFact("fr", plain("hunt", { trained: { ...gain, from: 13 } }));
    expect(fact?.parts).toEqual(seen);
    expect(fact?.label).not.toContain("Niveau");
    expect(fact?.parts.map((part) => part.icon)).not.toContainEqual(line("levelUp"));
  });

  it("ne dit rien quand aucun héros n'a appris", () => {
    expect(trainedFact("fr", report("defense", held))).toBeNull();
  });
});
