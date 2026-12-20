import { describe, expect, it } from "vitest";
import { BALANCE, PIGMENT_HUES, TRAIN_COUNT_MAX } from "@o27/data";
import {
  advance,
  alliancePercent,
  applyOrder,
  describeCreature,
  deserializeState,
  evolutionBonus,
  evolutionPercent,
  humanCard,
  modifierPercent,
  playerCell,
  serializeState,
  newHeroes,
} from "./index";
import {
  SAVE_V11,
  SAVE_V12,
  SAVE_V13,
  SAVE_V14,
  SAVE_V15,
  SAVE_V16,
  SAVE_V17,
  SAVE_V18,
  SAVE_V19,
  SAVE_V20,
  SAVE_V21,
  SAVE_V22,
  SAVE_V23,
  SAVE_V24,
  SAVE_V25,
  SAVE_V26,
  SAVE_V27,
  SAVE_V28,
  SAVE_V29,
  SAVE_V30,
  SAVE_V31,
  SAVE_V32,
} from "./saves.fixture";
import { compoundPercent } from "./stats";
import { LATER_BUILDINGS } from "./save-organelles";

/**
 * Ce que la version 32 écrit d’une partie plus ancienne : le numéro ; les quatre bâtiments de
 * l'ADR 0104 à la fin de chaque liste d'organites (la partie, son cliché de présence), au niveau
 * 1 si le palier de la partie les ouvrait, au niveau 0 sinon (version 24) ; et le rang des
 * cellules filles que son palier lui avait ouvert, juste avant les rapports (version 26, lot 3) ;
 * puis ses héros : les dix coffres d’arrivée d’une partie neuve (version 27, ADR 0135). Leur
 * Emballeur et leur Estomac sont déjà à 0, sans chantier : la version 28 n’y change rien d’autre
 * (ADR 0136). Aucun coffre de plus des tâches n'attend (version 29). Les trois recherches des héros
 * sont à 0, à la fin des évolutions (version 30). La version 31 n’ajoute rien à une partie sans
 * espionnage (ADR 0146).
 */
function rewritten(save: string, version: number): string {
  const { tier } = JSON.parse(save) as { tier: number };
  const added = LATER_BUILDINGS.map(
    (id) => `"${id}":${String(tier >= BALANCE.organelles[id].tier ? 1 : 0)}`,
  ).join(",");
  const rank = BALANCE.troopRanks.filter((entry) => entry.formerTier <= tier).length + 1;
  const ranked = save
    .replace(`"version":${String(version)}`, '"version":32')
    .replace(',"reports":', `,"troopRank":${String(rank)},"reports":`);
  const placed = version < 24 ? ranked.replace(/("receptor":\d+)\}/g, `$1,${added}}`) : ranked;
  return withHeroResearch(
    placed.replace(',"reports":', `,"heroes":${JSON.stringify(newHeroes())},"reports":`),
  );
}

/** Les trois recherches des héros (version 30), à 0, ajoutées à la fin des évolutions. */
function withHeroResearch(save: string): string {
  return save.replace(/("digestion":\d+)\}/, '$1,"ferocity":0,"rampart":0,"current":0}');
}

/**
 * Une partie de la version 27, 28 ou 31 réécrite : le numéro, aucun coffre de plus en attente, et les
 * trois recherches des héros à 0.
 */
function withoutBonus(save: string, version: number): string {
  return withHeroResearch(
    save
      .replace(`"version":${String(version)}`, '"version":32')
      .replace('"arrival":4,', '"arrival":4,"bonus":0,'),
  );
}

describe("les sauvegardes figées se relisent toujours (B-20)", () => {
  it("une partie de la version 11 se relit sans case propre ni trajet, et rien d'autre ne change", () => {
    const state = deserializeState(SAVE_V11);
    expect(state.version).toBe(32);
    expect(state.place).toBeNull();
    expect(state.move).toBeNull();
    // Récrite, elle ne diffère de l'ancienne que par le numéro et les champs nouveaux.
    const again = JSON.parse(serializeState(state)) as Record<string, unknown>;
    const before = JSON.parse(SAVE_V11) as Record<string, unknown>;
    expect({ ...again, version: 11, place: undefined, move: undefined }).toEqual({
      ...before,
      place: undefined,
      move: undefined,
      // Palier 8 : le rang 2 des cellules filles, qu'il avait déjà (version 26, lot 3).
      troopRank: 2,
      // Les coffres d'arrivée des héros (version 27, ADR 0135).
      heroes: newHeroes(),
      // Les trois recherches des héros, à 0 (version 30).
      evolutions: { ...(before.evolutions as object), ferocity: 0, rampart: 0, current: 0 },
      // Palier 8 : le Plasmide, le Réticulum et le Symbiosome sont ouverts, pas les Jonctions.
      organelles: {
        ...(before.organelles as object),
        plasmid: 1,
        reticulum: 1,
        symbiosome: 1,
        junctions: 0,
      },
    });
  });

  it("une partie de la version 12 garde sa case propre et son trajet", () => {
    const state = deserializeState(SAVE_V12);
    expect(state.place).toEqual({ x: -3, y: -90 });
    expect(state.move).toEqual({
      x: -5,
      y: -96,
      startsAt: 1800522749273,
      arrivesAt: 1800523338364,
    });
    expect(playerCell(state)).toEqual({ x: -3, y: -90 });
    // Récrite, elle ne diffère de l'ancienne que par le numéro (les versions 13 à 23 n'ajoutent que
    // des champs facultatifs, et cette partie n'en a aucun), et les quatre bâtiments de la version 24.
    expect(serializeState(state)).toBe(rewritten(SAVE_V12, 12));
    // Et le trajet arrive comme prévu.
    const there = advance(state, 1800523338364).state;
    expect(playerCell(there)).toEqual({ x: -5, y: -96 });
    expect(humanCard(there)).toMatchObject({ x: -5, y: -96 });
  });

  it("une partie de la version 13 garde la case de l'attaquant dans son rapport (ADR 0063)", () => {
    const state = deserializeState(SAVE_V13);
    expect(state.version).toBe(32);
    expect(state.reports[0]?.kind).toBe("defense");
    expect(state.reports[0]?.battle?.foeAt).toEqual({ x: -86, y: 89 });
    // Elle n'a reçu aucune récompense de tuto (la version 14 n'existait pas encore).
    expect(state.tutorialRewards).toEqual([]);
    expect(serializeState(state)).toBe(rewritten(SAVE_V13, 13));
  });

  it("une partie de la version 14 garde ses tutos récompensés (ADR 0070)", () => {
    const state = deserializeState(SAVE_V14);
    expect(state.version).toBe(32);
    expect(state.tutorialRewards).toEqual(["Harvest", "Build", "Chest"]);
    // Elle n'a choisi aucun pigment (la version 15 n'existait pas encore).
    expect(state.pigment).toBeNull();
    expect(state.paths).toEqual({ breath: null, sense: null, body: null });
    expect(serializeState(state)).toBe(rewritten(SAVE_V14, 14));
  });

  it("une partie de la version 15 garde son pigment, et les autres le voient (ADR 0075)", () => {
    const state = deserializeState(SAVE_V15);
    expect(state.pigment).toBe("cobalt");
    // Elle n'a pris aucune branche (la version 16 n'existait pas encore).
    expect(state.paths).toEqual({ breath: null, sense: null, body: null });
    expect(serializeState(state)).toBe(rewritten(SAVE_V15, 15));
    expect(humanCard(state).hue).toBe(PIGMENT_HUES.cobalt);
    expect(describeCreature(state).hue).toBe(PIGMENT_HUES.cobalt);
  });

  it("un pigment abîmé est refusé", () => {
    const good = '"pigment":"cobalt"';
    expect(SAVE_V15).toContain(good);
    expect(deserializeState(SAVE_V15.replace(good, '"pigment":null')).pigment).toBeNull();
    for (const bad of ['"pigment":"gold"', '"pigment":220', '"pigment":""']) {
      expect(() => deserializeState(SAVE_V15.replace(good, bad))).toThrow(TypeError);
    }
  });

  it("une partie de la version 16 garde sa branche et ses troupes de branche (RJ-04)", () => {
    const state = deserializeState(SAVE_V16);
    expect(state.version).toBe(32);
    // La perception n'existait pas encore : elle se relit sans choix.
    expect(state.paths).toEqual({
      breath: { path: "fermentation", at: 1800820800000 },
      sense: null,
      body: null,
    });
    expect(state.troops.metopus).toBe(12);
    expect(state.pigment).toBe("cobalt");
    // Les troupes des branches non prises ne sont pas écrites : elles se relisent à zéro.
    expect(SAVE_V16).not.toContain("diatom");
    expect(state.troops.diatom).toBe(0);
    expect(state.troops.nauplius).toBe(0);
    // Récrite, elle ne diffère de l'ancienne que par le numéro : une fourche laissée ouverte
    // n'est pas écrite.
    expect(serializeState(state)).toBe(rewritten(SAVE_V16, 16));
  });

  it("une partie de la version 17 garde ses deux branches et ses troupes de la perception (RJ-07)", () => {
    const state = deserializeState(SAVE_V17);
    expect(state.version).toBe(32);
    expect(state.paths).toEqual({
      breath: { path: "fermentation", at: 1800820800000 },
      sense: { path: "ocellus", at: 1800822600000 },
      body: null,
    });
    expect(state.troops.metopus).toBe(12);
    expect(state.troops.erythropsidinium).toBe(5);
    expect(SAVE_V17).not.toContain("nauplius");
    expect(state.troops.nauplius).toBe(0);
    // Récrite, elle ne diffère de l'ancienne que par le numéro : le corps n'est pas écrit.
    expect(serializeState(state)).toBe(rewritten(SAVE_V17, 17));
  });

  it("une partie de la version 18 garde ses trois branches et ses troupes du corps (RJ-08)", () => {
    const state = deserializeState(SAVE_V18);
    expect(state.version).toBe(32);
    expect(state.paths).toEqual({
      breath: { path: "fermentation", at: 1800820800000 },
      sense: { path: "ocellus", at: 1800822600000 },
      body: { path: "greatPredator", at: 1800824400000 },
    });
    expect(state.troops.erythropsidinium).toBe(5);
    expect(state.troops.ctenophore).toBe(4);
    expect(SAVE_V18).not.toContain("volvox");
    expect(state.troops.volvox).toBe(0);
    expect(state.beatenRivals).toEqual([]);
    // Récrite, elle ne diffère de l'ancienne que par le numéro : aucun ennemi pillé n'est écrit.
    expect(serializeState(state)).toBe(rewritten(SAVE_V18, 18));
  });

  it("une partie de la version 19 garde les ennemis déjà pillés (ADR 0080)", () => {
    const state = deserializeState(SAVE_V19);
    expect(state.version).toBe(32);
    expect(state.beatenRivals).toEqual(["o:3", "o:7"]);
    expect(state.boosts).toBe(2);
    expect(serializeState(state)).toBe(rewritten(SAVE_V19, 19));
  });

  it("une partie de la version 20 garde la minute pour annuler son chantier (QV-12)", () => {
    const state = deserializeState(SAVE_V20);
    expect(state.undo).toEqual({
      target: "construction",
      what: "nucleus",
      level: 2,
      until: state.now + 60_000,
      paid: { sugar: 320_000_000, bricks: 150_000_000, proteins: 0 },
    });
    // Le joueur n'y a jamais été vu : aucun cliché (la version 21 n'existait pas encore).
    expect(state.presence).toBeNull();
    expect(serializeState(state)).toBe(rewritten(SAVE_V20, 20));
  });

  it("une partie de la version 21 garde le cliché de la dernière présence du joueur", () => {
    const state = deserializeState(SAVE_V21);
    expect(state.presence).toEqual({
      at: state.now,
      resources: state.resources,
      organelles: state.organelles,
      tier: 11,
    });
    expect(serializeState(state)).toBe(rewritten(SAVE_V21, 21));
  });

  it("une partie de la version 22 garde sa file de naissances et sa minute pour annuler (ADR 0096)", () => {
    const state = deserializeState(SAVE_V22);
    expect(state.training).toMatchObject({ troop: "metopus", remaining: 4 });
    expect(state.trainingQueue.map((lot) => [lot.troop, lot.count])).toEqual([
      ["erythropsidinium", 2],
      ["metopus", 3],
    ]);
    expect(state.undo).toMatchObject({ target: "training", what: "metopus", level: 3 });
    expect(serializeState(state)).toBe(rewritten(SAVE_V22, 22));
    // Dix minutes plus tard, la file s'est vidée dans l'ordre : neuf cellules de plus.
    const later = advance(state, state.now + 600_000).state;
    expect(later.trainingQueue).toEqual([]);
    expect(later.troops.metopus).toBe(state.troops.metopus + 7);
    expect(later.troops.erythropsidinium).toBe(state.troops.erythropsidinium + 2);
  });

  it("une partie de la version 23 garde l'attaque annoncée, et le combat se fait contre ce rival (ADR 0105)", () => {
    const state = deserializeState(SAVE_V23);
    expect(state.incoming).toEqual({
      rival: "o:462",
      from: { x: -91, y: 76 },
      departsAt: 1800855840000,
      arrivesAt: 1800857640000,
    });
    // Récrite, elle reçoit les quatre bâtiments de la version 24 (ADR 0104) et le rang 4.
    expect(serializeState(state)).toBe(rewritten(SAVE_V23, 23));
    // Une partie de la version 22 n'avait rien d'annoncé.
    expect(deserializeState(SAVE_V22).incoming).toBeNull();
    const fights = (text: string): readonly string[] =>
      advance(deserializeState(text), 1800857640000).events.flatMap((event) =>
        event.type === "attackRepelled" || event.type === "attackSuffered" ? [event.rival] : [],
      );
    expect(fights(SAVE_V23)).toEqual(["o:462"]);
    // o:7 porte la même bannière : annoncé, il ferait demi-tour sans combat.
    expect(fights(SAVE_V23.replace('"rival":"o:462"', '"rival":"o:7"'))).toEqual([]);
  });

  it("une partie de la version 24 garde ses quatre bâtiments (ADR 0104), et son attaque annoncée", () => {
    const state = deserializeState(SAVE_V24);
    expect(state.version).toBe(32);
    expect(state.incoming).toEqual(deserializeState(SAVE_V23).incoming);
    expect(state.organelles).toMatchObject({
      plasmid: 3,
      reticulum: 2,
      symbiosome: 0,
      junctions: 1,
    });
    expect(state.presence?.organelles).toMatchObject({
      plasmid: 3,
      reticulum: 2,
      symbiosome: 0,
      junctions: 1,
    });
    // Récrite, elle reçoit le rang de cellules filles de son palier 11, le rang 4 ; aucun de ses
    // rapports n’est un demi-tour.
    expect(state.troopRank).toBe(4);
    expect(serializeState(state)).toBe(rewritten(SAVE_V24, 24));
  });

  it("une partie de la version 25 garde la raison de son demi-tour (ADR 0105)", () => {
    const state = deserializeState(SAVE_V25);
    expect(state.version).toBe(32);
    expect(state.reports[0]).toEqual({
      at: 1800826200000,
      kind: "turnback",
      won: true,
      who: "o:7",
      sugar: 0,
      bricks: 0,
      proteins: 0,
      lost: 0,
      troops: 0,
      reason: "ally",
    });
    expect(state.reports.slice(1)).toEqual(deserializeState(SAVE_V24).reports);
    // Récrite, elle reçoit le rang de son palier 11 (lot 3, version 26).
    expect(serializeState(state)).toBe(rewritten(SAVE_V25, 25));
  });

  it("un demi-tour sans raison, ou une raison sur un autre rapport, est refusé", () => {
    const turnback =
      '"kind":"turnback","won":true,"who":"o:7","sugar":0,"bricks":0,"proteins":0,"lost":0,"troops":0';
    expect(SAVE_V25).toContain(`${turnback},"reason":"ally"`);
    expect(() => deserializeState(SAVE_V25.replace(',"reason":"ally"', ""))).toThrow(
      "sauvegarde invalide : rapport",
    );
    expect(() => deserializeState(SAVE_V25.replace('"reason":"ally"', '"reason":"bored"'))).toThrow(
      "sauvegarde invalide : rapport",
    );
    expect(() =>
      deserializeState(SAVE_V25.replace('"kind":"turnback"', '"kind":"defense"')),
    ).toThrow("sauvegarde invalide : rapport");
  });

  it("une partie de la version 26 garde son rang de cellules filles et sa recherche (lot 3)", () => {
    const state = deserializeState(SAVE_V26);
    expect(state.version).toBe(32);
    expect(state.troopRank).toBe(3);
    expect(state.rankResearch).toEqual({ rank: 4, endsAt: 1800860400000 });
    // Récrite, elle ne gagne que ses héros : les dix coffres d'arrivée (version 27, ADR 0135),
    // et les trois recherches des héros à 0 (version 30).
    expect(serializeState(state)).toBe(
      withHeroResearch(
        SAVE_V26.replace('"version":26', '"version":32').replace(
          ',"reports":',
          `,"heroes":${JSON.stringify(newHeroes())},"reports":`,
        ),
      ),
    );
    // La recherche s'achève à son heure, une seule fois : le rang 4 est acquis.
    const done = advance(state, 1800860400000);
    expect(done.state.troopRank).toBe(4);
    expect(done.state.rankResearch).toBeNull();
    expect(done.events.filter((event) => event.type === "troopRankDone")).toEqual([
      { type: "troopRankDone", at: 1800860400000, rank: 4 },
    ]);
  });

  it("une partie de la version 27 garde ses héros, et se réécrit à l'identique (règle B-20)", () => {
    const state = deserializeState(SAVE_V27);
    expect(state.version).toBe(32);
    expect(state.heroes).toMatchObject({
      amber: 140,
      chests: 7,
      arrival: 4,
      opened: 6,
      offense: "heros-coelacanthe",
      defense: "heros-limule",
    });
    expect(state.heroes.owned["heros-limule"]).toEqual({ level: 3, stars: 1, absorbed: 0 });
    expect(state.heroes.cells["heros-tiktaalik"]).toBe(9);
    expect(serializeState(state)).toBe(withoutBonus(SAVE_V27, 27));
  });

  it("une partie de la version 28 se relit sans rien perdre, sans coffre de plus en attente", () => {
    const state = deserializeState(SAVE_V28);
    expect(state.version).toBe(32);
    expect(state.organelles).toMatchObject({ golgi: 0, lysosome: 0, plasmid: 3 });
    expect(state.construction).toMatchObject({ organelle: "plasmid", toLevel: 4 });
    expect(state.heroes.bonus).toBe(0);
    expect(serializeState(state)).toBe(withoutBonus(SAVE_V28, 28));
  });

  it("une partie de la version 29 garde son coffre de plus, et gagne les recherches des héros à 0", () => {
    const state = deserializeState(SAVE_V29);
    expect(state.version).toBe(32);
    expect(state.heroes).toMatchObject({ chests: 7, arrival: 4, bonus: 1 });
    expect(state.evolutions).toMatchObject({ ferocity: 0, rampart: 0, current: 0 });
    expect(serializeState(state)).toBe(
      withHeroResearch(SAVE_V29.replace('"version":29', '"version":32')),
    );
  });

  it("une partie de la version 30 garde ses recherches des héros, et se réécrit au seul numéro près", () => {
    const state = deserializeState(SAVE_V30);
    expect(state.version).toBe(32);
    expect(state.evolutions).toMatchObject({ venom: 0, ferocity: 3, rampart: 1, current: 0 });
    expect(serializeState(state)).toBe(SAVE_V30.replace('"version":30', '"version":32'));
    // Dès la version 30, une recherche des héros absente ou abîmée est refusée (règle B-20).
    for (const broken of [
      SAVE_V30.replace('"ferocity":3,', ""),
      SAVE_V30.replace('"rampart":1', '"rampart":-1'),
      SAVE_V30.replace('"current":0', '"current":0.5'),
    ]) {
      expect(() => deserializeState(broken)).toThrow(TypeError);
    }
  });

  it("un coffre de plus abîmé ou plus nombreux que les coffres fermés est refusé (règle B-20)", () => {
    const broken = [
      SAVE_V29.replace('"bonus":1', '"bonus":4'),
      SAVE_V29.replace('"bonus":1', '"bonus":-1'),
      SAVE_V29.replace('"bonus":1', '"bonus":1.5'),
      SAVE_V29.replace('"bonus":1,', ""),
    ];
    for (const save of broken) expect(() => deserializeState(save)).toThrow(TypeError);
  });

  it("une partie de la version 31 garde ses espionnages, son héros et sa Paroi, et reçoit la forme des héros (ADR 0146)", () => {
    const state = deserializeState(SAVE_V31);
    expect(state.version).toBe(32);
    expect(state.reports[0]?.spy).toMatchObject({ level: 9, defense: 31, troops: { hunter: 12 } });
    expect(state.reports[1]).toMatchObject({ kind: "spy", won: false });
    expect(state.reports[1]?.spy).toBeUndefined();
    const battle = state.reports[3]?.battle;
    expect(battle?.defender.hero).toEqual({ hero: "heros-limule", level: 3, stars: 1, percent: 4 });
    expect(battle?.defender.lines[0]).toMatchObject({ key: "wall", level: 0 });
    // Écrite sur la forme de la 28 : aucun coffre de plus en attente, les recherches des héros à 0.
    expect(state.heroes.bonus).toBe(0);
    expect(state.evolutions).toMatchObject({ ferocity: 0, rampart: 0, current: 0 });
    expect(serializeState(state)).toBe(withoutBonus(SAVE_V31, 31));
  });

  it("une partie de la version 32 garde ses récits et ses héros, et se réécrit à l'identique", () => {
    const state = deserializeState(SAVE_V32);
    expect(state.version).toBe(32);
    expect(state.reports[0]?.spy).toMatchObject({ level: 9, defense: 31 });
    expect(state.reports[3]?.battle?.defender.hero).toMatchObject({ hero: "heros-limule" });
    expect(state.heroes).toMatchObject({ chests: 7, arrival: 4, bonus: 1 });
    expect(state.evolutions).toMatchObject({ ferocity: 3, rampart: 1, current: 0 });
    expect(serializeState(state)).toBe(SAVE_V32);
    // Dès la version 32, un coffre de plus ou une recherche des héros absents sont refusés.
    for (const broken of [
      SAVE_V32.replace('"bonus":1,', ""),
      SAVE_V32.replace('"ferocity":3,', ""),
    ]) {
      expect(() => deserializeState(broken)).toThrow(TypeError);
    }
  });

  it("un rang ou une recherche abîmés sont refusés (règle B-20)", () => {
    const broken = [
      SAVE_V26.replace('"troopRank":3', '"troopRank":0'),
      SAVE_V26.replace('"troopRank":3', '"troopRank":9'),
      SAVE_V26.replace('"troopRank":3', '"troopRank":"3"'),
      SAVE_V26.replace('"troopRank":3,', ""),
      SAVE_V26.replace('"rank":4', '"rank":5'),
      SAVE_V26.replace('"endsAt":1800860400000', '"endsAt":-1'),
    ];
    for (const text of broken) {
      expect(text).not.toBe(SAVE_V26);
      expect(() => deserializeState(text)).toThrow(TypeError);
    }
  });

  it("une partie d’avant la version 26 garde les rangs que son palier lui avait ouverts", () => {
    // Palier 11 : les rangs 2, 3 et 4 (ne jamais retirer) ; aucune recherche en cours.
    expect(deserializeState(SAVE_V24).troopRank).toBe(4);
    expect(deserializeState(SAVE_V24).rankResearch).toBeNull();
    // La version 25 (le demi-tour, ADR 0105) ne savait rien des rangs : la même règle.
    expect(deserializeState(SAVE_V25).troopRank).toBe(4);
    expect(deserializeState(SAVE_V25).rankResearch).toBeNull();
    // Palier 9 : le rang 2 seulement ; palier 8 : le rang 2 ; palier 6 : le rang 1.
    expect(deserializeState(SAVE_V13).troopRank).toBe(2);
    expect(deserializeState(SAVE_V11).troopRank).toBe(2);
    const tier = (n: number): string =>
      SAVE_V24.replace('"tier":11,"tapBudgetAt"', `"tier":${String(n)},"tapBudgetAt"`);
    expect(deserializeState(tier(6)).troopRank).toBe(1);
    expect(deserializeState(tier(10)).troopRank).toBe(3);
    expect(deserializeState(tier(12)).troopRank).toBe(5);
  });

  it("une partie d’avant la version 24 reçoit les bâtiments de ses paliers déjà atteints, au niveau 1", () => {
    // Palier 11 : tout est ouvert, rien n’est retiré (compagnon, bannière, évolutions).
    const late = deserializeState(SAVE_V22);
    expect(late.organelles).toMatchObject({
      plasmid: 1,
      reticulum: 1,
      symbiosome: 1,
      junctions: 1,
    });
    // Le cliché prend les mêmes niveaux : le bilan d’absence ne les raconte pas comme bâtis.
    expect(late.presence?.organelles).toMatchObject({
      plasmid: 1,
      reticulum: 1,
      symbiosome: 1,
      junctions: 1,
    });
    // Une partie de la version 23 (l’attaque annoncée) les reçoit de même, et garde son annonce.
    const announced = deserializeState(SAVE_V23);
    expect(SAVE_V23).not.toContain("plasmid");
    expect(announced.organelles).toEqual(late.organelles);
    expect(announced.presence?.organelles).toEqual(late.presence?.organelles);
    expect(announced.incoming?.rival).toBe("o:462");
    const tier = (n: number): string =>
      SAVE_V22.replace('"tier":11,"tapBudgetAt"', `"tier":${String(n)},"tapBudgetAt"`);
    expect(tier(4)).not.toBe(SAVE_V22);
    // Palier 4 : le Plasmide seulement ; palier 3 : aucun.
    expect(deserializeState(tier(4)).organelles).toMatchObject({
      plasmid: 1,
      reticulum: 0,
      symbiosome: 0,
      junctions: 0,
    });
    expect(deserializeState(tier(3)).organelles).toMatchObject({
      plasmid: 0,
      reticulum: 0,
      symbiosome: 0,
      junctions: 0,
    });
    const tier23 = SAVE_V23.replace('"tier":11,"tapBudgetAt"', '"tier":4,"tapBudgetAt"');
    expect(tier23).not.toBe(SAVE_V23);
    expect(deserializeState(tier23).organelles).toMatchObject({
      plasmid: 1,
      reticulum: 0,
      symbiosome: 0,
      junctions: 0,
    });
    // Les ordres de ses mécaniques restent ouverts : changer de bannière ne demande rien de plus.
    const moved = applyOrder(late, { type: "joinAlliance", banner: "krk" }, late.now);
    expect(moved.ok ? null : moved.error).not.toBe("needsOrganelle");
  });

  it("une évolution en cours d’une partie de la version 22 reste valide, et s’achève", () => {
    const research = '"research":{"evolution":"venom","toLevel":1,"endsAt":1800825000000}';
    const old = SAVE_V22.replace('"research":null', research);
    expect(old).not.toBe(SAVE_V22);
    const state = deserializeState(old);
    expect(state.research).toEqual({ evolution: "venom", toLevel: 1, endsAt: 1800825000000 });
    const done = advance(state, 1800825000000).state;
    expect(done.evolutions.venom).toBe(1);
    expect(done.research).toBeNull();
  });

  it("une partie de la version 24 sans l’un de ses bâtiments est refusée", () => {
    const main = '"receptor":5,"plasmid":3,"reticulum":2,"symbiosome":0,"junctions":1}';
    expect(SAVE_V24).toContain(main);
    expect(() =>
      deserializeState(
        SAVE_V24.replaceAll(main, '"receptor":5,"plasmid":3,"reticulum":2,"symbiosome":0}'),
      ),
    ).toThrow("sauvegarde invalide : junctions");
    expect(() => deserializeState(SAVE_V24.replace('"plasmid":3', '"plasmid":-1'))).toThrow(
      "sauvegarde invalide : plasmid",
    );
  });

  it("une file de naissances abîmée est refusée : trop de lots, ou un lot trop grand (règle B-20)", () => {
    const lot = '{"troop":"metopus","count":3,"paid":{"sugar":1,"bricks":1,"proteins":1}}';
    const queue = (lots: string): string =>
      SAVE_V22.replace(/"trainingQueue":\[[^\]]*\]/, `"trainingQueue":[${lots}]`);
    const tooMany = Array.from({ length: BALANCE.training.queueSize + 1 }, () => lot).join(",");
    expect(() => deserializeState(queue(tooMany))).toThrow("sauvegarde invalide : file");
    const huge = lot.replace('"count":3', `"count":${String(TRAIN_COUNT_MAX + 1)}`);
    expect(() => deserializeState(queue(huge))).toThrow("sauvegarde invalide : file");
    const full = Array.from({ length: BALANCE.training.queueSize }, () => lot).join(",");
    expect(deserializeState(queue(full)).trainingQueue).toHaveLength(BALANCE.training.queueSize);
  });

  it("une partie d'avant la règle de l'entretien déjà réduit se relit telle quelle (ADR 0093)", () => {
    // La règle ne change pas la forme de l'état : ni champ, ni version. Une partie avec Sobriété,
    // la Dormance et l'entretien partagé de l'alliance se relit et se réécrit sans rien perdre ;
    // son entretien suit la règle dès le prochain calcul : les réductions se multiplient.
    const old = SAVE_V20.replace('"frugal":0', '"frugal":6').replace(
      '"mutations":[]',
      '"mutations":["dormancy"]',
    );
    const state = deserializeState(old);
    expect(state.version).toBe(32);
    expect(serializeState(state)).toBe(rewritten(old, 20));
    const parts = [
      evolutionPercent(state, "upkeep"),
      alliancePercent(state, "upkeep"),
      BALANCE.mutations.dormancy.percent,
    ];
    expect(parts.every((percent) => percent < 0)).toBe(true);
    expect(modifierPercent(state, "upkeep")).toBe(
      Math.max(BALANCE.modifierFloorPercent, compoundPercent(parts)),
    );
  });

  it("une liste d'ennemis pillés abîmée, mal rangée ou trop tôt venue est refusée", () => {
    const good = '"beatenRivals":["o:3","o:7"]';
    expect(SAVE_V19).toContain(good);
    for (const bad of [
      '"beatenRivals":["o:7","o:3"]',
      '"beatenRivals":["o:3","o:3"]',
      '"beatenRivals":["o:3",7]',
      '"beatenRivals":[""]',
      '"beatenRivals":"o:3"',
    ]) {
      expect(() => deserializeState(SAVE_V19.replace(good, bad))).toThrow(TypeError);
    }
    // Avant la version 19, la liste n'existait pas : elle est ignorée, la partie repart de zéro.
    const v18 = deserializeState(SAVE_V19.replace('"version":19', '"version":18'));
    expect(v18.beatenRivals).toEqual([]);
  });

  it("une partie d'avant RJ-03 se relit sans tirage : rien n'y était écrit (ADR 0069)", () => {
    // Le monde 27 endormait Nage rapide et favorisait Toxines. Le tirage se calculait depuis la
    // graine du monde ; la sauvegarde n'en gardait rien. Une partie de ce monde, avec deux
    // niveaux de Toxines exprimés sous l'ancien tirage, se relit et se réécrit comme la même
    // partie sans ces niveaux : seule la version de sauvegarde change, rien d'un tirage.
    const old = SAVE_V18.replace('"venom":0', '"venom":2');
    const state = deserializeState(old);
    expect(state.worldSeed).toBe(27);
    const plain = serializeState(deserializeState(SAVE_V18));
    expect(serializeState(state)).toBe(plain.replace('"venom":0', '"venom":2'));
    // Ses deux niveaux de Toxines valent ce qu'ils valent partout : ni plus, ni moins.
    expect(evolutionPercent(state, "attack")).toBe(evolutionBonus("venom", 2));
    expect(evolutionBonus("venom", 2)).toBeGreaterThan(0);
    // Et l'évolution que l'ancien tirage endormait s'exprime.
    const result = applyOrder(state, { type: "research", evolution: "pursuit" }, state.now);
    expect(result.ok).toBe(true);
  });

  it("une branche du corps abîmée, mal rangée, sans perception ou trop tôt venue est refusée", () => {
    const good =
      '"sense":{"path":"ocellus","at":1800822600000},"body":{"path":"greatPredator","at":1800824400000}}';
    expect(SAVE_V18).toContain(good);
    for (const bad of [
      // Une branche de la perception rangée sous le corps, et une branche inconnue.
      '"sense":{"path":"ocellus","at":1},"body":{"path":"pseudopods","at":2}}',
      '"sense":{"path":"ocellus","at":1},"body":{"path":"predator","at":2}}',
      // Le corps sans la perception : les fourches se tranchent dans l'ordre.
      '"sense":null,"body":{"path":"shell","at":2}}',
    ]) {
      expect(() => deserializeState(SAVE_V18.replace(good, bad))).toThrow(TypeError);
    }
    expect(() =>
      deserializeState(
        SAVE_V18.replace(
          '"paths":{"breath":{"path":"fermentation","at":1800820800000},"sense":{"path":"ocellus","at":1800822600000},',
          '"paths":{"breath":{"path":"fermentation","at":1800820800000},',
        ),
      ),
    ).toThrow(TypeError);
    // Une partie de la version 17 ne pouvait pas avoir de corps : elle est refusée.
    const v17 = SAVE_V18.replace('"version":18', '"version":17');
    expect(() => deserializeState(v17)).toThrow(TypeError);
  });

  it("une branche de la perception abîmée, mal rangée ou trop tôt venue est refusée", () => {
    const good =
      '"paths":{"breath":{"path":"fermentation","at":1800820800000},"sense":{"path":"ocellus","at":1800822600000}}';
    expect(SAVE_V17).toContain(good);
    for (const bad of [
      // Une branche du souffle rangée sous la perception, et l'inverse.
      '"paths":{"breath":{"path":"fermentation","at":1},"sense":{"path":"photosynthesis","at":2}}',
      '"paths":{"breath":{"path":"ocellus","at":1},"sense":{"path":"ocellus","at":2}}',
      '"paths":{"breath":{"path":"fermentation","at":1},"sense":{"path":"eye","at":2}}',
      // La perception sans le souffle : les fourches se tranchent dans l'ordre.
      '"paths":{"sense":{"path":"ocellus","at":2}}',
      '"paths":{"breath":null,"sense":{"path":"ocellus","at":2}}',
    ]) {
      expect(() => deserializeState(SAVE_V17.replace(good, bad))).toThrow(TypeError);
    }
    // Une partie de la version 16 ne pouvait pas avoir de perception : elle est refusée.
    const v16 = SAVE_V17.replace('"version":17', '"version":16');
    expect(() => deserializeState(v16)).toThrow(TypeError);
    // Le souffle seul, en version 17 : la perception reste à choisir.
    const breath = deserializeState(
      SAVE_V17.replace(good, '"paths":{"breath":{"path":"fermentation","at":1800820800000}}'),
    );
    expect(breath.paths.sense).toBeNull();
  });

  it("une branche abîmée est refusée", () => {
    const good = '"paths":{"breath":{"path":"fermentation","at":1800820800000}}';
    expect(SAVE_V16).toContain(good);
    for (const bad of [
      '"paths":{"breath":{"path":"nope","at":1800820800000}}',
      '"paths":{"breath":{"path":"fermentation"}}',
      '"paths":{"breath":{"path":"fermentation","at":-1}}',
      '"paths":{"breath":"fermentation"}',
      '"paths":[]',
    ]) {
      expect(() => deserializeState(SAVE_V16.replace(good, bad))).toThrow(TypeError);
    }
    // Une fourche inconnue n'est pas ignorée : elle est refusée.
    expect(() =>
      deserializeState(
        SAVE_V16.replace(good, '"paths":{"breath":null,"sight":{"path":"fermentation","at":0}}'),
      ),
    ).toThrow(TypeError);
    expect(() =>
      deserializeState(SAVE_V16.replace(good, '"paths":{"breath":null,"other":null}')),
    ).toThrow(TypeError);
    const none = deserializeState(SAVE_V16.replace(good, '"paths":{"breath":null}'));
    expect(none.paths).toEqual({ breath: null, sense: null, body: null });
  });

  it("une liste de tutos récompensés abîmée est refusée", () => {
    const good = '"tutorialRewards":["Harvest","Build","Chest"]';
    expect(SAVE_V14).toContain(good);
    for (const bad of [
      '"tutorialRewards":["Harvest","Nope"]',
      '"tutorialRewards":"Harvest"',
      '"tutorialRewards":[1]',
    ]) {
      expect(() => deserializeState(SAVE_V14.replace(good, bad))).toThrow(TypeError);
    }
  });

  it("une case de l'autre camp abîmée est refusée", () => {
    const good = '"foeAt":{"x":-86,"y":89}';
    expect(SAVE_V13).toContain(good);
    for (const bad of [
      '"foeAt":{"x":-86}',
      '"foeAt":{"x":1.5,"y":89}',
      '"foeAt":{"x":1000,"y":89}',
    ]) {
      expect(() => deserializeState(SAVE_V13.replace(good, bad))).toThrow(TypeError);
    }
  });

  it("une case ou un trajet abîmés sont refusés", () => {
    const broken = [
      SAVE_V12.replace('"place":{"x":-3,"y":-90}', '"place":{"x":-3}'),
      SAVE_V12.replace('"place":{"x":-3,"y":-90}', '"place":{"x":-3,"y":5000}'),
      SAVE_V12.replace('"place":{"x":-3,"y":-90}', '"place":"ici"'),
      SAVE_V12.replace('"startsAt":1800522749273', '"startsAt":1900000000000'),
      SAVE_V12.replace('"arrivesAt":1800523338364', '"arrivesAt":-1'),
    ];
    for (const text of broken) {
      expect(text).not.toBe(SAVE_V12);
      expect(() => deserializeState(text)).toThrow(TypeError);
    }
  });
});
