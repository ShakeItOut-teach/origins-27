import { MICRO, createPlayer, nearRivals } from "@o27/core";
import type { Battle, Report } from "@o27/core";
import { describe, expect, it } from "vitest";
import {
  againChoice,
  againChoiceKept,
  againOrder,
  againRefusal,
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
    defender: side(defense, []),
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
    expect(foeReports(all, "o:1")).toHaveLength(2);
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
    });
  });

  it("un refus du moteur est dit avec le chemin", () => {
    const state = createPlayer(1, 0, 1000);
    const order = againOrder(report("raid", { who: "o:99999", battle: battle(1, 2) }));
    expect(order).not.toBeNull();
    if (order !== null) expect(againRefusal(state, order)).not.toBeNull();
  });
});

describe("« Refaire », demandé moins souvent (QV-02 bis)", () => {
  it("la réponse gardée dit la même chose, et suit des troupes parties", () => {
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
    expect(againChoiceKept(ready, raid, true)).toEqual(againChoice(ready, raid, true));
    expect(againChoiceKept(ready, raid, true)?.refusal).toBeNull();
    // Dans la même seconde, les troupes sont parties : le refus arrive tout de suite.
    const gone = { ...ready, now: ready.now + 250, troops: base.troops };
    expect(againChoiceKept(gone, raid, true)).toEqual(againChoice(gone, raid, true));
    expect(againChoiceKept(gone, raid, true)?.refusal).not.toBeNull();
  });
});
