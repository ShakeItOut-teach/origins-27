import { createPlayer, rivalName, withCrowd } from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FoeBar, JournalSheet } from "../ui/JournalSheet";
import { StoryNext } from "../ui/StoryNext";
import { battleFoe } from "./battleFoe";
import { humanCard } from "./human.fixture";
import { foeReports } from "./journal";
import { nameOf, reportTitle } from "./reportText";
import { spyFoiled } from "./rivalView";

const ARRIVED = 5_000;
const alone = createPlayer(7, 0, 9_000, { worldSeed: 27, slot: 4 });
const ORGANISM = rivalName(alone, "o:12");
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

describe("les rapports d'un seul rival, quand la place a changé de mains", () => {
  const before = report("defense", ARRIVED - 1);
  const after = report("raid", ARRIVED + 1);

  it("ne mélangent pas l'organisme et le joueur", () => {
    expect(foeReports([after, before], before, ARRIVED)).toEqual([before]);
    expect(foeReports([after, before], after, ARRIVED)).toEqual([after]);
    expect(foeReports([after, before], after, 0)).toEqual([after, before]);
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
