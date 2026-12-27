import { createPlayer, totalPower, withCrowd } from "@o27/core";
import type { Battle, PlayerState, Report } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FoeBar, JournalSheet } from "../ui/JournalSheet";
import { StoryNext } from "../ui/StoryNext";
import { battleFoe } from "./battleFoe";
import { battleFacing } from "./battleReport";
import { humanCard } from "./human.fixture";
import { foeReports } from "./journal";
import { nameOf, reportTitle } from "./reportText";
import { spyFoiled } from "./rivalView";
import { RIVALS, at, troopPlayer } from "./sorties.fixture";

const ARRIVED = 5_000;
const alone = createPlayer(7, 0, 9_000, { worldSeed: 27, slot: 4 });
const ORGANISM = "Spécimen\u00A013";
const PLAYER = "Nova recens";

const seen = (slot: number, since?: number): PlayerState =>
  withCrowd(alone, {
    cards: [
      { ...humanCard(slot), name: PLAYER, hue: 1, ...(since === undefined ? {} : { since }) },
    ],
  });

function report(kind: Report["kind"], at: number, more: Partial<Report> = {}): Report {
  const none = { sugar: 0, bricks: 0, proteins: 0, lost: 0, troops: 0 };
  return { at, kind, won: false, who: "o:12", ...none, ...more };
}

describe("un rapport d'avant l'arrivée d'un joueur sur cette place", () => {
  it("une défense perdue accuse l'organisme d'alors, pas le joueur arrivé après", () => {
    const old = report("defense", ARRIVED - 1);
    const state = seen(12, ARRIVED);
    expect(reportTitle("fr", state, old)).toBe(`${ORGANISM} vous a pillé`);
    expect(nameOf("fr", state, old)).toBe(ORGANISM);
    expect(battleFoe(state, old)).toEqual(battleFoe(alone, old));
    expect(battleFoe(state, old).camp).toBe("pve");
  });

  it("sur une place d'invité, l'ancien joueur n'a plus de nom", () => {
    const old = report("defense", ARRIVED - 1, { who: "o:503" });
    expect(reportTitle("fr", seen(503, ARRIVED), old)).toBe("Un rival vous a pillé");
    expect(battleFoe(seen(503, ARRIVED), old).camp).toBe("pvp");
  });

  it("un demi-tour nomme l'organisme qui venait, même quand le joueur était déjà là", () => {
    const back = report("turnback", ARRIVED + 100, { reason: "human" });
    expect(reportTitle("fr", seen(12, ARRIVED), back)).toContain(ORGANISM);
    expect(nameOf("fr", seen(12, ARRIVED), back)).toBe(ORGANISM);
  });

  it("un combat d'après son arrivée, ou une vitrine sans date, garde le nom du joueur", () => {
    for (const [state, at] of [
      [seen(12, ARRIVED), ARRIVED],
      [seen(12), 1],
    ] as const) {
      const fight = report("defense", at);
      expect(reportTitle("fr", state, fight)).toBe(`${PLAYER} vous a pillé`);
      expect(battleFoe(state, fight).camp).toBe("pvp");
    }
  });
});

function battle(foeLoss: number | null, mine: Battle["mine"]): Battle {
  const camp = (lossPercent: number | null) => ({ troops: [], lines: [], total: 9, lossPercent });
  const [attacker, defender] = [camp(20), camp(20)];
  const foe = camp(foeLoss);
  return mine === "attacker"
    ? { mine, attacker, defender: foe, attackerWon: false, kind: null }
    : { mine, attacker: foe, defender, attackerWon: true, kind: null };
}

function next(state: PlayerState, shown: Report): string {
  const nothing = (): void => undefined;
  const actions = { onOrder: () => true, onFoe: nothing, onClose: nothing };
  return renderToStaticMarkup(
    createElement(StoryNext, { state, lang: "fr", report: shown, ...actions }),
  );
}

describe("un combat daté de son retour, après l'arrivée d'un joueur", () => {
  const state = seen(12, ARRIVED);
  const human = report("raid", ARRIVED + 2, { battle: battle(20, "attacker") });
  const bar = (foe: Report): string =>
    renderToStaticMarkup(createElement(FoeBar, { state, lang: "fr", foe, onAll: () => undefined }));

  it("un combat contre l'organisme, daté après l'arrivée du joueur, nomme l'organisme", () => {
    const fights = [
      report("raid", ARRIVED + 1, { battle: battle(null, "attacker") }),
      report("defense", ARRIVED + 1, { battle: battle(null, "defender") }),
    ];
    for (const fight of fights) {
      expect(reportTitle("fr", state, fight)).toContain(ORGANISM);
      expect(nameOf("fr", state, fight)).toBe(ORGANISM);
      expect(battleFoe(state, fight)).toEqual(battleFoe(alone, fight));
      expect(battleFoe(state, fight).camp).toBe("pve");
      expect(next(state, fight)).toContain(`Ne voir que les rapports avec ${ORGANISM}`);
      expect(bar(fight)).toContain(ORGANISM);
      expect(foeReports({ ...state, reports: [human, fight] }, fight)).toEqual([fight]);
      expect(foeReports({ ...state, reports: [human, fight] }, human)).toEqual([human]);
    }
  });

  it("le joueur combattu parti, sa place rendue au robot : le rapport n'accuse pas le robot", () => {
    for (const fight of [human, report("defense", ARRIVED, { battle: battle(20, "defender") })]) {
      expect(nameOf("fr", alone, fight)).toBe("Un rival");
      expect(reportTitle("fr", alone, fight)).not.toContain(ORGANISM);
      expect(battleFoe(alone, fight)).toMatchObject({ camp: "pvp", hue: null });
    }
    const robot = report("raid", ARRIVED + 3, { battle: battle(null, "attacker") });
    const both = { ...alone, reports: [robot, human] };
    expect(foeReports(both, human)).toEqual([human]);
    expect(foeReports(both, robot)).toEqual([robot]);
  });

  it("un espionnage réussi chez un joueur parti ne nomme pas le robot", () => {
    const spied = (spy: Report["spy"]): string =>
      reportTitle("fr", alone, report("spy", ARRIVED + 1, { won: true, ...(spy && { spy }) }));
    expect(spied({ level: 1, total: 9 })).toBe("Espionnage chez un rival");
    expect(spied({ level: 5, defense: 9 })).toBe(`Espionnage chez ${ORGANISM}`);
    expect(spied(undefined)).toBe(`Espionnage chez ${ORGANISM}`);
  });

  it("un allié secouru puis parti se dit « Un allié », pas « Un rival »", () => {
    const helped = { ...report("escort", ARRIVED, { won: true }), battle: battle(20, "defender") };
    expect(reportTitle("fr", alone, helped)).toBe("Vos renforts ont aidé un allié à tenir");
    expect(reportTitle("en", alone, helped)).toBe("Your reinforcements helped an ally hold");
    const names = battleFacing("fr", alone, helped).camps.map((camp) => camp.name);
    expect(names).toEqual(["Un rival", "Un allié"]);
    expect(battleFoe(alone, helped).camp).toBe("ally");
  });

  it("un combat contre le joueur garde son nom et son camp", () => {
    const defended = report("defense", ARRIVED + 1, { battle: battle(20, "defender") });
    for (const fight of [human, defended]) {
      expect(nameOf("fr", state, fight)).toBe(PLAYER);
      expect(battleFoe(state, fight).camp).toBe("pvp");
      expect(bar(fight)).toContain(PLAYER);
    }
  });
});

describe("« Refaire », quand la place a changé de mains", () => {
  const ready = troopPlayer({ shieldUntil: 0 });
  const who = at(RIVALS, 0);
  const troops = [{ troop: "hunter", count: 5, each: 9, strong: false, lost: 0 }] as const;
  const sentBy = battle(20, "attacker");
  const fought = { ...sentBy, attacker: { ...sentBy.attacker, troops } };
  const raid = report("raid", ready.now - 10, { who, battle: fought });
  const held = (since?: number): PlayerState => {
    const card = { ...humanCard(Number(who.slice(2))), name: PLAYER, tier: 9, zone: ready.zone };
    const scores = { ...card.scores, power: totalPower(ready) };
    const dated = since === undefined ? {} : { since };
    return withCrowd(ready, { cards: [{ ...card, scores, ...dated }] });
  };

  it("Refaire, sous un rapport d'avant son arrivée, n'attaque pas le joueur", () => {
    const html = next(held(ready.now - 5), raid);
    expect(html).toContain("La cible n’est plus là.");
    expect(html).not.toContain('data-testid="journal-again"');
  });

  it("Refaire, sous un combat contre un joueur parti, n'attaque pas le robot", () => {
    const html = next(ready, { ...raid });
    expect(html).toContain("La cible n’est plus là.");
    expect(html).not.toContain('data-testid="journal-again"');
  });

  it("depuis son arrivée, ou sans date, le bouton reste", () => {
    for (const since of [raid.at, undefined]) {
      expect(next(held(since), { ...raid })).toContain('data-testid="journal-again"');
    }
  });
});

describe("les rapports d'un seul rival, quand la place a changé de mains", () => {
  const before = report("defense", ARRIVED - 1);
  const after = report("raid", ARRIVED + 1);

  it("ne mélangent pas l'organisme et le joueur", () => {
    const reports = [after, before];
    expect(foeReports({ ...seen(12, ARRIVED), reports }, before)).toEqual([before]);
    expect(foeReports({ ...seen(12, ARRIVED), reports }, after)).toEqual([after]);
    expect(foeReports({ ...seen(12), reports }, after)).toEqual([after, before]);
  });

  it("la ligne d'un espionnage et la barre du filtre nomment celui du rapport", () => {
    const nothing = (): void => undefined;
    const state = seen(12, ARRIVED);
    const bar = (foe: Report): string =>
      renderToStaticMarkup(createElement(FoeBar, { state, lang: "fr", foe, onAll: nothing }));
    expect(bar(before)).toContain(ORGANISM);
    expect(bar(after)).toContain(PLAYER);
    const reports = [report("spy", ARRIVED - 1)];
    const props = { state: { ...state, reports }, lang: "fr", isNew: () => false } as const;
    const list = renderToStaticMarkup(createElement(JournalSheet, { ...props, onClose: nothing }));
    expect(list).toContain(`Ne voir que les rapports avec ${ORGANISM}`);
    expect(list).not.toContain(PLAYER);
  });

  it("le bouton nomme celui du rapport", () => {
    const button = (shown: Report): string =>
      renderToStaticMarkup(
        createElement(StoryNext, {
          state: seen(12, ARRIVED),
          lang: "fr",
          report: shown,
          onClose: () => undefined,
          onFoe: () => undefined,
        }),
      );
    expect(button(before)).toContain(ORGANISM);
    expect(button(after)).toContain(PLAYER);
  });
});

it("un espionnage déjoué par l'ancien occupant ne se lit pas sur la fiche du nouveau", () => {
  const failed = { ...seen(12, ARRIVED), reports: [report("spy", ARRIVED - 1)] };
  expect(spyFoiled(failed, "o:12")).toBe(false);
  expect(spyFoiled({ ...failed, reports: [report("spy", ARRIVED)] }, "o:12")).toBe(true);
});
