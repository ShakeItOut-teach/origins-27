import {
  MICRO,
  createPlayer,
  higherRivals,
  nearRivals,
  partyOf,
  preyOffer,
  raidOffer,
  visiblePrey,
  withCrowd,
} from "@o27/core";
import type { Alliance, Battle, HumanCard, PlayerState, Report, Rival } from "@o27/core";
import { ALLIANCE_TECH_IDS, RANKING_IDS, PLAIN_PORTRAIT } from "@o27/data";
import type { Order } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { StoryNext } from "../ui/StoryNext";
import { translate } from "./text";
import { PREYS, RIVALS, at, hunt, raid, sent, trip, troopPlayer } from "./sorties.fixture";
import {
  againChoice,
  againChoiceKept,
  againReading,
  againOrder,
  foeReports,
  groupHarvests,
  inTab,
  missingForce,
} from "./journal";

function report(kind: Report["kind"], extra: Partial<Report> = {}): Report {
  return {
    at: 0,
    kind,
    won: true,
    who: "",
    sugar: 0,
    bricks: 0,
    proteins: 0,
    lost: 0,
    troops: 0,
    ...extra,
  };
}

function battle(attack: number, defense: number): Battle {
  const side = (total: number, troops: Battle["attacker"]["troops"]) => ({
    troops,
    lines: [],
    total,
    lossPercent: 0,
  });
  return {
    mine: "attacker",
    attacker: side(attack, [
      { troop: "hunter", count: 3, each: 10, strong: false, lost: 1 },
      { troop: "armored", count: 2, each: 5, strong: false, lost: 0 },
    ]),
    defender: { ...side(defense, []), lossPercent: null },
    attackerWon: attack > defense,
    kind: null,
  };
}

describe("les onglets du journal", () => {
  it("tout garde tout, les combats laissent les récoltes, les récoltes laissent les combats", () => {
    const harvest = report("harvest");
    const raid = report("raid");
    expect([inTab("all", harvest), inTab("all", raid)]).toEqual([true, true]);
    expect([inTab("fights", harvest), inTab("fights", raid)]).toEqual([false, true]);
    expect([inTab("harvests", harvest), inTab("harvests", raid)]).toEqual([true, false]);
  });
});

describe("les récoltes à la suite réunies (QV-04)", () => {
  it("deux récoltes ou plus à la suite deviennent une ligne qui fait les comptes", () => {
    const entries = groupHarvests([
      report("harvest", { sugar: 5, bricks: 1 }),
      report("harvest", { sugar: 7, lost: 2 }),
      report("raid", { who: "o:1" }),
      report("harvest", { proteins: 3 }),
    ]);
    expect(entries.map((entry) => entry.kind)).toEqual(["harvests", "one", "one"]);
    expect(entries[0]).toMatchObject({ sugar: 12, bricks: 1, proteins: 0, lost: 2 });
  });

  it("les combats restent un par un", () => {
    const entries = groupHarvests([report("raid"), report("hunt")]);
    expect(entries.map((entry) => entry.kind)).toEqual(["one", "one"]);
  });
});

describe("les rapports d'un seul rival (QV-05)", () => {
  it("garde les attaques données, reçues et les renforts avec lui, rien d'autre", () => {
    const all = [
      report("raid", { who: "o:1" }),
      report("defense", { who: "o:1" }),
      report("raid", { who: "o:2" }),
      report("hunt", { who: "o:1" }),
    ];
    const state = { ...createPlayer(1, 0, 1000), reports: all };
    expect(foeReports(state, report("raid", { who: "o:1" }))).toHaveLength(2);
  });
});

describe("la défaite dit ce qui manquait (QV-06)", () => {
  it("il faut dépasser l'autre camp d'au moins un", () => {
    expect(missingForce(report("raid", { won: false, battle: battle(80, 200) }))).toBe(121);
    expect(missingForce(report("hunt", { won: false, battle: battle(50, 50) }))).toBe(1);
  });

  it("rien à dire pour une victoire, une défense, ou sans détail du combat", () => {
    expect(missingForce(report("raid", { won: true, battle: battle(300, 200) }))).toBeNull();
    expect(missingForce(report("raid", { won: false }))).toBeNull();
    const defended = { ...battle(80, 200), mine: "defender" as const };
    expect(missingForce(report("defense", { won: false, battle: defended }))).toBeNull();
  });
});

describe("« Refaire » (QV-08)", () => {
  it("refait le même envoi, même cible et même troupe", () => {
    const order = againOrder(report("raid", { who: "o:3", battle: battle(1, 2) }));
    expect(order).toMatchObject({ type: "sendRaid", rival: "o:3" });
    expect(order !== null && "party" in order ? order.party : null).toMatchObject({
      hunter: 3,
      armored: 2,
    });
    expect(againOrder(report("hunt", { who: "h:1:2", battle: battle(1, 2) }))).toMatchObject({
      type: "sendHunt",
      prey: "h:1:2",
    });
    expect(againOrder(report("hunt", { who: "e:1:2:3", battle: battle(1, 2) }))).toMatchObject({
      type: "huntLeviathan",
      event: "e:1:2:3",
    });
  });

  it("ne sait pas refaire une défense, une récolte, ou un rapport sans détail", () => {
    expect(againOrder(report("harvest"))).toBeNull();
    expect(againOrder(report("raid", { who: "o:3" }))).toBeNull();
    const defended = { ...battle(1, 2), mine: "defender" as const };
    expect(againOrder(report("defense", { who: "o:3", battle: defended }))).toBeNull();
  });

  it("le choix de « Refaire » : rien sans ordre possible, sinon le refus à la place du bouton", () => {
    const state = createPlayer(1, 0, 1000);
    const raid = report("raid", { who: "o:99999", battle: battle(1, 2) });
    expect(againChoice(state, raid, false)).toBeNull();
    expect(againChoice(state, report("harvest"), true)).toBeNull();
    expect(againChoice(state, raid, true)).toMatchObject({ order: null });
    expect(againChoice(state, raid, true)?.refusal).not.toBeNull();
  });

  it("quand le moteur accepte, « Refaire » porte l'ordre à envoyer", () => {
    const base = createPlayer(7, 0, 1000);
    const rich = Object.fromEntries(Object.keys(base.resources).map((id) => [id, 5000 * MICRO]));
    const organelles = Object.fromEntries(
      Object.entries(base.organelles).map(([id, level]) => [
        id,
        id === "nucleus" ? 8 : Math.max(level, 4),
      ]),
    );
    const state = {
      ...base,
      tier: 6,
      energy: 10,
      resources: rich as typeof base.resources,
      organelles: organelles as typeof base.organelles,
      troops: { ...base.troops, hunter: 12, armored: 5 },
    };
    const rival = nearRivals(state)[0];
    expect(rival).toBeDefined();
    const raid = report("raid", { who: rival?.id ?? "", battle: battle(1, 2) });
    expect(againChoice(state, raid, true)).toMatchObject({
      order: { type: "sendRaid" },
      refusal: null,
      // L'énergie du bouton : celle que le moteur dépense, la même que la fiche du rival.
      energy: raidOffer(state, rival as Rival, state.now).energy,
    });
    // Et le bouton « Refaire » du récit le montre : l'éclair et ce chiffre (G-20).
    const html = renderToStaticMarkup(
      createElement(StoryNext, {
        state,
        lang: "fr",
        report: raid,
        onClose: () => undefined,
        onOrder: () => true,
      }),
    );
    expect(html).toMatch(
      new RegExp(
        `data-testid="journal-again-energy">.*${String(raidOffer(state, rival as Rival, state.now).energy)}</span>`,
      ),
    );
  });

  it.each([
    ["pendant une fenêtre", 60_000],
    ["au retour d'une pause, avant la visite", -600_000],
  ])(
    "tant qu'il reste de la première heure, « Refaire » garde le prix de la chasse, même quand l'envoi remplit l'énergie : %s",
    (_, window) => {
      const base = troopPlayer();
      const firstHour = { leftMs: 600_000, endsBy: base.now + 3_600_000 };
      const state = { ...base, energy: 3, energyAt: base.now + window, firstHour };
      for (const prey of visiblePrey(27, 4)) {
        const again = againChoice(
          state,
          report("hunt", { who: prey.id, battle: battle(1, 2) }),
          true,
        );
        expect(again).toMatchObject({ refusal: null, energy: preyOffer(prey, state).energy });
      }
    },
  );

  it("un refus du moteur est dit avec le chemin", () => {
    const state = createPlayer(1, 0, 1000);
    const raid = report("raid", { who: "o:99999", battle: battle(1, 2) });
    expect(againOrder(raid)).not.toBeNull();
    const choice = againChoice(state, raid, true);
    expect(choice?.order).toBeNull();
    expect(choice?.refusal).not.toBeNull();
  });
});

/** Un joueur prêt à refaire une attaque, et son rapport. */
function readyToRaid(): {
  readonly ready: PlayerState;
  readonly raid: Report;
  readonly base: PlayerState;
} {
  const base = createPlayer(7, 0, 1000);
  const rich = Object.fromEntries(Object.keys(base.resources).map((id) => [id, 5000 * MICRO]));
  const organelles = Object.fromEntries(
    Object.entries(base.organelles).map(([id, level]) => [
      id,
      id === "nucleus" ? 8 : Math.max(level, 4),
    ]),
  );
  const ready = {
    ...base,
    tier: 6,
    energy: 10,
    resources: rich as typeof base.resources,
    organelles: organelles as typeof base.organelles,
    troops: { ...base.troops, hunter: 12, armored: 5 },
  };
  const raid = report("raid", { who: nearRivals(ready)[0]?.id ?? "", battle: battle(1, 2) });
  return { ready, raid, base };
}

/** Un autre humain de la saison, vu par le joueur. */
function human(slot: number, seenAt: number): HumanCard {
  return {
    slot,
    name: "Autre",
    hue: 0,
    tier: 6,
    zone: 0,
    scores: Object.fromEntries(RANKING_IDS.map((id) => [id, 0])) as HumanCard["scores"],
    week: 0,
    contest: 0,
    seenAt,
    family: null,
    banner: null,
    given: 0,
    shield: 0,
    portrait: PLAIN_PORTRAIT,
  };
}

describe("« Refaire » dit pourquoi la cible est hors d'atteinte", () => {
  const refusal = (state: PlayerState, raid: Report): string => {
    const html = renderToStaticMarkup(
      createElement(StoryNext, {
        state,
        lang: "fr",
        report: raid,
        onClose: () => undefined,
        onOrder: () => true,
      }),
    );
    return /data-testid="journal-again-refusal">([^<]*)</.exec(html)?.[1] ?? "";
  };

  it("Refaire une attaque contre un joueur monté plus haut dit de remonter", () => {
    const { ready, raid } = readyToRaid();
    const card = { ...human(Number(raid.who.slice(2)), ready.now), zone: ready.zone + 1 };
    expect(refusal(withCrowd(ready, { cards: [card] }), raid)).toBe(
      translate("fr", "state.zoneClosed"),
    );
  });

  it("un organisme simulé monté plus haut aussi, une cible inconnue n'est plus là", () => {
    const { ready } = readyToRaid();
    const late = { ...ready, now: 20 * 86_400_000 };
    const [climbed] = higherRivals(late);
    if (climbed === undefined) throw new Error("personne plus haut");
    const raid = (who: string) => report("raid", { who, battle: battle(1, 2) });
    expect(refusal(late, raid(climbed.id))).toBe(translate("fr", "state.zoneClosed"));
    expect(refusal(late, raid("o:99999"))).toBe(translate("fr", "again.gone"));
  });
});

describe("« Refaire », demandé moins souvent (QV-02 bis)", () => {
  it("la réponse gardée dit la même chose, et suit des troupes parties", () => {
    const { ready, raid, base } = readyToRaid();
    expect(againChoiceKept(ready, raid, true)).toEqual(againChoice(ready, raid, true));
    expect(againChoiceKept(ready, raid, true)?.refusal).toBeNull();
    // Dans la même seconde, les troupes sont parties : le refus arrive tout de suite.
    const gone = { ...ready, now: ready.now + 250, troops: base.troops };
    expect(againChoiceKept(gone, raid, true)).toEqual(againChoice(gone, raid, true));
    expect(againChoiceKept(gone, raid, true)?.refusal).not.toBeNull();
  });

  it("rejoindre la bannière de la cible : le refus arrive dans la même seconde", () => {
    const { ready, raid } = readyToRaid();
    const banner = nearRivals(ready).find((rival) => rival.id === raid.who)?.banner ?? "aby";
    expect(againChoiceKept(ready, raid, true)?.refusal).toBeNull();
    const alliance = {
      banner,
      freeUntil: 0,
      points: 0,
      credits: 0,
      day: 0,
      donations: 0,
      donationCredits: 0,
      helped: 0,
      gift: false,
      tech: Object.fromEntries(ALLIANCE_TECH_IDS.map((id) => [id, 0])) as Alliance["tech"],
      recommended: null,
      syncedAt: 0,
    };
    const joined = { ...ready, now: ready.now + 250, alliance };
    expect(againReading(joined, true).key).not.toBe(againReading(ready, true).key);
    expect(againChoiceKept(joined, raid, true)).toEqual(againChoice(joined, raid, true));
    expect(againChoiceKept(joined, raid, true)?.refusal).not.toBeNull();
  });

  it("des troupes en plus, la puissance qui monte, la foule qui change : on redemande tout de suite", () => {
    const { ready } = readyToRaid();
    const key = againReading(ready, true).key;
    const stronger = { ...ready, troops: { ...ready.troops, hunter: ready.troops.hunter + 1 } };
    expect(againReading(stronger, true).key).not.toBe(key);
    const crowded = { ...ready, crowd: { cards: [human(ready.slot + 1, 1)] } };
    const moved = { ...ready, crowd: { cards: [human(ready.slot + 1, 2)] } };
    expect(againReading(crowded, true).key).not.toBe(key);
    expect(againReading(moved, true).key).not.toBe(againReading(crowded, true).key);
    // L’énergie qui remonte, elle, attend la seconde suivante.
    expect(againReading({ ...ready, energy: ready.energy + 1 }, true).key).toBe(key);
  });
});

describe("« Refaire » quand des marches sont en cours (ADR 0161)", () => {
  const story = (state: PlayerState, shown: Report): string =>
    renderToStaticMarkup(
      createElement(StoryNext, {
        state,
        lang: "fr",
        report: shown,
        onClose: () => undefined,
        onOrder: () => true,
      }),
    );
  const again = (index: number): Report =>
    report("raid", { who: at(RIVALS, index), battle: battle(1, 2) });

  it("une place libre : le bouton revient, même avec deux marches dehors", () => {
    const state = sent(troopPlayer(), trip(0), hunt(0));
    expect(story(state, again(0))).toContain('data-testid="journal-again"');
  });

  it("places pleines ou cible déjà visée : le refus dit quand, sans trou", () => {
    const full = sent(troopPlayer(), trip(0), hunt(0), raid(0));
    expect(story(full, again(1))).toMatch(/Vos 3 marches sont déjà en cours.* dans \d/);
    expect(story(full, again(0))).toMatch(/vise déjà cette cible.* dans \d/);
    expect(story(full, again(1))).not.toMatch(/\{[nt]\}/);
  });

  it("les cellules demandées sont en route : le refus dit d'attendre leur retour", () => {
    const { troops } = troopPlayer();
    const chase: Order = { type: "sendHunt", prey: at(PREYS, 0), party: troops };
    const away = sent(troopPlayer(), chase);
    expect(story(away, again(0))).toContain(translate("fr", "again.cellsOut"));
    const dead = { ...troopPlayer(), troops: partyOf({ hunter: 2, armored: 2 }) };
    expect(story(dead, again(0))).toContain(translate("fr", "again.noTroops"));
  });

  it("les cellules demandées se transforment : le refus parle de transformation, pas de route", () => {
    const { now } = troopPlayer();
    const price = { sugar: 1, bricks: 1, proteins: 1 };
    const lot = {
      troop: "hunter",
      into: "toxic",
      count: 60,
      remaining: 60,
      at: now,
      price,
    } as const;
    const troops = partyOf({ armored: 60, swift: 60 });
    const locked = troopPlayer({ troops, splicing: { nextAt: now + 60_000, lots: [lot] } });
    expect(story(locked, again(0))).toContain(translate("fr", "again.cellsSplicing"));
  });

  it("une partie en route, une partie en transformation : le refus dit les deux", () => {
    const { now } = troopPlayer();
    const price = { sugar: 1, bricks: 1, proteins: 1 };
    const pair = { troop: "hunter", into: "toxic" } as const;
    const lot = { ...pair, count: 2, remaining: 2, at: now, price };
    const chase = (hunter: number): PlayerState => {
      const troops = partyOf({ hunter, armored: 2 });
      const order: Order = { type: "sendHunt", prey: at(PREYS, 0), party: troops };
      const splicing = { nextAt: now + 60_000, lots: [lot] };
      return { ...sent(troopPlayer({ troops }), order), splicing };
    };
    expect(story(chase(1), again(0))).toContain(translate("fr", "again.cellsBoth"));
    expect(story(chase(3), again(0))).toContain(translate("fr", "again.cellsOut"));
  });
});
