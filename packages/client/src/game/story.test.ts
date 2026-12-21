import { DAY_MS, createPlayer, losesWithout } from "@o27/core";
import type { Battle, PlayerState, Report } from "@o27/core";
import { describe, expect, it } from "vitest";
import { ownReport } from "./reportText";
import type { BattleReport } from "./reportText";
import { reportsOpening } from "./reports-seen";
import { arrowToKeep, byCount, plateNumber, stepAt, storyFoe, storyOf, storySide } from "./story";
import { lostCells, storyFacts, troopsSaid } from "./storyText";

/** Les phrases d'une image du récit : ce qu'entend un lecteur d'écran. */
const storyLines = (...args: Parameters<typeof storyFacts>): string[] =>
  storyFacts(...args).map((fact) => fact.label);

/** Le récit d'un combat (ADR 0144) : quatre images tirées du seul rapport, aucune invention. */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS;
const NBSP = String.fromCharCode(0xa0);

const raidWon: Battle = {
  mine: "attacker",
  attacker: {
    troops: [
      { troop: "hunter", count: 4, each: 12, strong: false, lost: 1 },
      { troop: "carrier", count: 6, each: 9, strong: false, lost: 0 },
    ],
    lines: [],
    total: 102,
    lossPercent: 10,
  },
  defender: { troops: [], lines: [], total: 62, lossPercent: null },
  attackerWon: true,
  kind: "soft",
};

const defenseHeld: Battle = {
  mine: "defender",
  attacker: {
    troops: [{ troop: "hunter", count: 4, each: 12, strong: false, lost: 2 }],
    lines: [],
    total: 48,
    lossPercent: 30,
  },
  defender: {
    troops: [{ troop: "carrier", count: 3, each: 10, strong: false, lost: 1 }],
    lines: [{ key: "wall", value: 24, percent: 0 }],
    total: 54,
    lossPercent: 20,
  },
  attackerWon: false,
  kind: null,
};

function state(reports: readonly Report[] = []): PlayerState {
  return { ...createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 }), reports };
}

function report(kind: Report["kind"], battle: Battle, extra: Partial<Report> = {}): BattleReport {
  const base = { at: NOW - 60_000, who: "o:12", sugar: 0, bricks: 0, proteins: 0, lost: 0 };
  return { ...base, kind, won: true, troops: 0, battle, ...extra };
}

describe("le récit d'un combat", () => {
  it("une attaque se raconte en approche, choc, clé, retour ; une défense finit par « Après »", () => {
    const raid = report("raid", raidWon);
    expect(storyOf(state(), raid, raidWon).steps).toEqual(["approach", "clash", "key", "return"]);
    const held = report("defense", defenseHeld);
    expect(storyOf(state(), held, defenseHeld).steps).toEqual([
      "approach",
      "clash",
      "key",
      "after",
    ]);
  });

  it("le côté du joueur suit la sorte du rapport, ou à défaut son camp", () => {
    expect(storySide(report("hunt", raidWon), raidWon)).toBe("hunt");
    expect(storySide(report("leviathan", defenseHeld), defenseHeld)).toBe("defense");
    expect(storySide(report("escort", defenseHeld), defenseHeld)).toBe("escort");
    // Un rapport sans sorte de combat connue : le camp du joueur décide.
    expect(storySide(report("famine", raidWon), raidWon)).toBe("raid");
    expect(storySide(report("famine", defenseHeld), defenseHeld)).toBe("defense");
  });

  it("les cellules se rangent de la plus nombreuse à la moins nombreuse", () => {
    expect(byCount(raidWon.attacker.troops).map((entry) => entry.troop)).toEqual([
      "carrier",
      "hunter",
    ]);
  });

  it("la clé d'une attaque nomme la sorte qui pesait le plus, et dit si sans elle c'était perdu", () => {
    const raid = report("raid", raidWon);
    const story = storyOf(state(), raid, raidWon);
    // 6 × 9 = 54 contre 4 × 12 = 48 : les porteuses pèsent le plus.
    expect(story.decisive).toEqual({ troop: "carrier", count: 6, value: 54, needed: true });
    expect(story.lost).toBe(1);
    // 102 − 54 = 48, sous la garde de 62 : sans elles, c'était perdu.
    const lines = storyLines("fr", state(), raid, story, "key");
    expect(lines.join(" ")).toContain("Sans elles, c’était perdu.");
  });

  it("sans elle, l'attaque gagnait encore : la clé ne le prétend pas", () => {
    const easy: Battle = { ...raidWon, defender: { ...raidWon.defender, total: 20 } };
    const raid = report("raid", easy);
    expect(storyOf(state(), raid, easy).decisive?.needed).toBe(false);
  });

  it("« sans elles » suit le juge du combat : à égalité, l'attaque échoue et la défense tient", () => {
    // Attaque : 102 − 40 = 62, égale à la garde de 62 : l'attaque échouait.
    expect(losesWithout(raidWon, 40)).toBe(true);
    expect(losesWithout(raidWon, 39)).toBe(false);
    // Défense : 54 − 6 = 48, égale à l'attaque de 48 : la défense tenait encore.
    expect(losesWithout(defenseHeld, 6)).toBe(false);
    expect(losesWithout(defenseHeld, 7)).toBe(true);
  });

  it("la clé d'une défense dit ce que comptaient la membrane et la Paroi", () => {
    const held = report("defense", defenseHeld);
    const story = storyOf(state(), held, defenseHeld);
    expect(story.decisive).toBeNull();
    expect(story.wall).toEqual({ value: 24, needed: true, level: null });
    const lines = storyLines("fr", state(), held, story, "key");
    expect(lines.join(" ")).toContain(`Membrane et Paroi${NBSP}: 24.`);
    expect(lines.join(" ")).toContain("Sans elles, la défense cédait.");
  });

  it("l'approche nomme les cellules qui partent, ou celles qui arrivent", () => {
    const raid = report("raid", raidWon);
    const lines = storyLines("fr", state(), raid, storyOf(state(), raid, raidWon), "approach");
    expect(lines[0]).toMatch(/^Vos cellules filles partent vers .+\. /);
    expect(lines[0]).toMatch(new RegExp(`Noctiluque${NBSP}: 6 et Phagocyte${NBSP}: 4\\.$`));
    const held = report("defense", defenseHeld);
    const story = storyOf(state(), held, defenseHeld);
    expect(storyLines("fr", state(), held, story, "approach")[0]).toMatch(
      /envoie ses cellules filles vers votre cellule\. /,
    );
    // En face, des cellules simulées : on ne sait pas lesquelles.
    const unseen: Battle = { ...defenseHeld, attacker: { ...defenseHeld.attacker, troops: [] } };
    const blind = report("defense", unseen);
    expect(
      storyLines("fr", state(), blind, storyOf(state(), blind, unseen), "approach")[0],
    ).toMatch(/vient vers votre cellule\.$/);
  });

  it("le choc et le retour disent les forces, le butin, les pertes et la réserve pleine", () => {
    const raid = report("raid", raidWon, { sugar: 3_000_000, lost: 2_000_000 });
    const story = storyOf(state(), raid, raidWon);
    expect(storyLines("fr", state(), raid, story, "clash")).toEqual([
      `Votre attaque${NBSP}: 102. Sa défense${NBSP}: 62.`,
    ]);
    expect(storyLines("fr", state(), raid, story, "return")).toEqual([
      "Retour avec le butin.",
      "1 cellule perdue",
      "2 perdu, réserve pleine.",
    ]);
  });

  it("après une défense : rien de pris, ou une part des réserves ; et les renforts disent l'allié", () => {
    const held = report("defense", defenseHeld);
    expect(storyLines("fr", state(), held, storyOf(state(), held, defenseHeld), "after")[0]).toBe(
      "Repoussée. Rien n’a été pris.",
    );
    const broke: Battle = { ...defenseHeld, attackerWon: true };
    const taken = report("defense", broke, { won: false });
    expect(storyLines("fr", state(), taken, storyOf(state(), taken, broke), "after")[0]).toBe(
      "Elle emporte une part de vos réserves.",
    );
    const escort = report("escort", defenseHeld, { won: false });
    const story = storyOf(state(), escort, defenseHeld);
    // Des renforts : l'issue est celle de l'allié, comme le dit le rapport.
    expect(story.won).toBe(false);
    expect(storyLines("fr", state(), escort, story, "after")[0]).toBe("Votre allié a été pillé.");
  });

  it("des renforts : le récit dit les pertes du joueur, jamais les cellules ni la Paroi de l'allié", () => {
    const ally: Battle = {
      ...defenseHeld,
      defender: {
        troops: [{ troop: "carrier", count: 10, each: 10, strong: false, lost: 2 }],
        lines: [{ key: "wall", value: 24, percent: 0 }],
        total: 124,
        lossPercent: 20,
      },
    };
    const escort = report("escort", ally, { troops: 1, who: "o:3" });
    const story = storyOf(state(), escort, ally);
    expect(story.mine).toEqual([]);
    expect(story.wall).toBeNull();
    expect(story.lost).toBe(1);
    expect(story.foe.hue).toBeNull();
    expect(storyLines("fr", state(), escort, story, "after")).toContain(lostCells("fr", 1));
    expect(storyLines("fr", state(), escort, story, "approach").join(" ")).not.toMatch(
      /Noctiluque/,
    );
    const key = storyLines("fr", state(), escort, story, "key").join(" ");
    expect(key).not.toMatch(/maison|Paroi|membrane/);
  });

  it("une défaite dit ce qui aurait suffi, sans jamais parler de chance", () => {
    const lost: Battle = {
      ...raidWon,
      attackerWon: false,
      defender: { ...raidWon.defender, total: 140 },
    };
    const raid = report("raid", lost, { won: false });
    const lines = storyLines("fr", state(), raid, storyOf(state(), raid, lost), "key");
    expect(lines.join(" ")).toMatch(/de plus, vous l’emportiez\./);
    expect(lines.join(" ")).not.toMatch(/chance|hasard/i);
  });

  it("le portrait d'en face est un organisme du monde, d'une teinte stable", () => {
    const raid = report("raid", raidWon);
    const foe = storyFoe(state(), raid, raidWon);
    expect(foe.camp).toBe("pve");
    expect(foe.seed).toBe("o:12");
    expect(foe.prey).toBeNull();
    expect(storyFoe(state(), raid, raidWon).hue).toBe(foe.hue);
    // Une proie n'a pas de teinte sur la carte : son pictogramme, aucune teinte inventée.
    const hunt = report("hunt", raidWon, { who: "h:10:20" });
    expect(storyFoe(state(), hunt, raidWon)).toMatchObject({ hue: null, prey: "soft" });
  });

  it("une cellule seule s'accorde au singulier, en français comme en anglais (G-35)", () => {
    const alone: Battle = {
      ...raidWon,
      attacker: {
        ...raidWon.attacker,
        troops: [{ troop: "hunter", count: 1, each: 12, strong: false, lost: 0 }],
        total: 102,
      },
    };
    const raid = report("raid", alone);
    const fr = storyLines("fr", state(), raid, storyOf(state(), raid, alone), "approach");
    expect(fr[0]).toMatch(/^Votre cellule fille part vers .+\. /);
    expect(fr[0]?.endsWith(`Phagocyte${NBSP}: 1.`)).toBe(true);
    const en = storyLines("en", state(), raid, storyOf(state(), raid, alone), "approach");
    expect(en[0]).toMatch(/^Your daughter cell sets off towards .+\.$/);
    // Contre-épreuve : plusieurs cellules, le pluriel revient.
    const many = storyLines(
      "en",
      state(),
      report("raid", raidWon),
      storyOf(state(), report("raid", raidWon), raidWon),
      "approach",
    );
    expect(many[0]).toMatch(/^Your daughter cells set off/);
  });

  it("la sorte décisive seule, et le conseil d'une seule cellule, au singulier", () => {
    const pair: Battle = {
      ...raidWon,
      attacker: {
        ...raidWon.attacker,
        troops: [
          { troop: "carrier", count: 1, each: 60, strong: false, lost: 0 },
          { troop: "hunter", count: 4, each: 12, strong: false, lost: 0 },
        ],
        total: 108,
      },
    };
    const raid = report("raid", pair);
    const lines = storyLines("fr", state(), raid, storyOf(state(), raid, pair), "key");
    expect(lines.join(" ")).toContain(
      `Votre cellule «${NBSP}Noctiluque${NBSP}» compte pour 60 à elle seule.`,
    );
    expect(lines.join(" ")).toContain("Sans elle, c’était perdu.");
    // Il manquait 1 de force à une attaque perdue : une seule cellule aurait suffi.
    const short: Battle = {
      ...raidWon,
      attackerWon: false,
      defender: { ...raidWon.defender, total: 102 },
    };
    const lost = report("raid", short, { won: false });
    const advice = storyLines("fr", state(), lost, storyOf(state(), lost, short), "key");
    expect(advice).toContain(
      `Avec une cellule «${NBSP}Phagocyte${NBSP}» de plus, vous l’emportiez.`,
    );
    expect(advice.join(" ")).toContain("Il vous manquait 1 de force");
  });

  it("seul le rapport du joueur se raconte : un combat lu dans le fil n'invente pas de butin", () => {
    const kept = report("raid", raidWon, { sugar: 3_000_000 });
    const mine = state([kept]);
    // Le fil de l'alliance refait le combat sans butin : on retrouve le vrai rapport.
    const fromFeed = { ...kept, sugar: 0 };
    expect(ownReport(mine, fromFeed)).toBe(kept);
    // Contre-épreuve : un combat que le joueur ne garde pas ne se raconte pas.
    expect(ownReport(mine, { ...kept, at: kept.at - 1 })).toBeNull();
    expect(ownReport(state(), fromFeed)).toBeNull();
  });

  it("au bord du récit, l'autre flèche garde le focus (F-12)", () => {
    expect(arrowToKeep("next", 1, 4)).toBe("next");
    expect(arrowToKeep("next", 3, 4)).toBe("previous");
    expect(arrowToKeep("previous", 2, 4)).toBe("previous");
    expect(arrowToKeep("previous", 0, 4)).toBe("next");
  });

  it("le dernier vu d'avant la visite est figé à l'ouverture des Récits", () => {
    const closed = { reading: false, before: 100 };
    // La page s'ouvre : on garde le dernier vu de cet instant, avant qu'il ne soit marqué lu.
    const opened = reportsOpening(closed, true, 300);
    expect(opened).toEqual({ reading: true, before: 300 });
    // Pendant la visite, le dernier vu avance (tout est lu) : l'ouverture ne bouge pas.
    expect(reportsOpening(opened, true, 900)).toBe(opened);
    // Contre-épreuve : la visite suivante repart du nouveau dernier vu.
    expect(reportsOpening(reportsOpening(opened, false, 900), true, 900).before).toBe(900);
  });

  it("les planches se numérotent en chiffres romains, et on ne sort pas du récit", () => {
    expect([0, 1, 2, 3].map(plateNumber)).toEqual(["I", "II", "III", "IV"]);
    expect(plateNumber(9)).toBe("X");
    expect(stepAt(-1, 4)).toBe(0);
    expect(stepAt(7, 4)).toBe(3);
  });

  it("au plus trois sortes nommées, et la sorte et l'heure en tête", () => {
    expect(troopsSaid("fr", [])).toBe("");
    expect(troopsSaid("fr", raidWon.defender.troops)).toBe("");
    // Trois sortes : la virgule, le « et » et le point viennent des textes (F-07).
    const three = [
      { troop: "hunter", count: 4, each: 12, strong: false, lost: 0 },
      { troop: "carrier", count: 2, each: 9, strong: false, lost: 0 },
      { troop: "armored", count: 1, each: 20, strong: false, lost: 0 },
    ] as const;
    expect(troopsSaid("fr", three)).toBe(
      `Phagocyte${NBSP}: 4, Noctiluque${NBSP}: 2 et Dinoflagellé cuirassé${NBSP}: 1`,
    );
    expect(troopsSaid("en", three)).toBe(
      "Phagocyte: 4, Noctiluca: 2 and Armoured dinoflagellate: 1",
    );
  });

  it("les cellules perdues s'accordent au nombre, en français comme en anglais", () => {
    expect(lostCells("fr", 1)).toBe("1 cellule perdue");
    expect(lostCells("fr", 2)).toBe("2 cellules perdues");
    expect(lostCells("en", 1)).toBe("1 cell lost");
    expect(lostCells("en", 3)).toBe("3 cells lost");
  });
});
