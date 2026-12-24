import { nearRivals, partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it, vi } from "vitest";
import { againChoice } from "../game/journal";
import { old, player, render, report, simulated } from "./battleSheet.fixture";

vi.mock("../game/useLegend", () => ({
  useLegend: () => ({
    open: true,
    toggle: () => undefined,
    id: "legende",
    button: { current: null },
    panel: { current: null },
  }),
}));

const legend = (html: string): string[] =>
  [...html.matchAll(/data-legend="([^"]+)"/g)].map((found) => found[1] ?? "");
const times = (html: string, id: string): number =>
  legend(html).filter((entry) => entry === id).length;

const beaten = report({
  won: false,
  sugar: 0,
  battle: { ...simulated, attackerWon: false, defender: { ...simulated.defender, total: 9_999 } },
});

function readyToRaid(): PlayerState {
  const base = player();
  return {
    ...base,
    tier: 6,
    energy: 10,
    organelles: { ...base.organelles, nucleus: 8, nursery: 4, wall: 4 },
    troops: partyOf({ hunter: 160, toxic: 120 }),
  };
}

describe("la légende du rapport ouvert", () => {
  it("la légende ouverte nomme la clé du pli, même sans élément décisif", () => {
    for (const shown of [beaten, report(), report({ kind: "escort" })])
      expect(times(render(shown), "key")).toBe(1);
  });

  it("l'expérience du héros se lit sous le butin, et la légende la nomme (ADR 0173)", () => {
    const trained = { hero: "heros-helicoprion", experience: 740, level: 13, from: 13 } as const;
    const html = render(report({ won: false, trained }));
    expect(html).toContain('data-testid="battle-trained"');
    const entry = /data-legend="level".*?<\/li>/s.exec(html)?.[0] ?? "";
    expect(entry).toContain("Niveau, et l’expérience qui le fait monter");
    expect(times(html, "levelUp")).toBe(0);
    expect(render(report())).not.toContain('data-testid="battle-trained"');
  });

  it("entre deux autres joueurs, la légende et la couleur sont celles du vainqueur affiché", () => {
    const names = { attacker: "Ragophe", defender: "Limule", title: "Ragophe contre Limule" };
    const html = render(report({ won: false }), false, names);
    expect(legend(html)).toContain("won");
    expect(legend(html)).not.toContain("beaten");
    expect(html).toContain('data-won="true"');
    const mine = render(report({ won: false }));
    expect(legend(mine)).toContain("beaten");
    expect(mine).toContain('data-won="false"');
  });

  it("une ancienne chasse ne montre aucune icône que la légende ignore", () => {
    const html = render(old({ kind: "hunt", who: "h:1:2" }));
    const face = /data-testid="foe-face".*?<\/header>/s.exec(html)?.[0] ?? "";
    const shown = [...face.matchAll(/data-icon="([^"]+)"/g)].map((found) => found[1] ?? "");
    expect(
      shown.filter((icon) => !["help", "close"].includes(icon) && !legend(html).includes(icon)),
    ).toEqual([]);
  });

  it("la légende nomme la flèche et l'énergie de « Refaire » seulement quand il est proposé", () => {
    const refused = render(beaten);
    expect(refused).toContain('data-testid="journal-again-refusal"');
    expect([times(refused, "again"), times(refused, "energy")]).toEqual([0, 0]);
    const ready = readyToRaid();
    const again = nearRivals(ready)
      .map((rival) => ({ ...beaten, who: rival.id }))
      .find((shown) => againChoice(ready, shown, true)?.refusal === null);
    if (again === undefined) throw new Error("cible attendue");
    const offered = render(again, true, undefined, false, { ...ready, reports: [again] });
    expect(offered).toContain('data-testid="journal-again"');
    expect([times(offered, "again"), times(offered, "energy")]).toEqual([1, 1]);
  });

  it("la légende nomme la mire ou la bannière montrée, et elles seules (G-60, ADR 0177)", () => {
    const named = (html: string): string[] => {
      const zone = html.slice(html.indexOf('data-testid="relation-legend"'));
      if (!html.includes('data-testid="relation-legend"')) return [];
      return [...zone.slice(0, zone.indexOf("</p>")).matchAll(/data-relation="(\w+)"/g)].map(
        ([, relation]) => relation ?? "",
      );
    };
    expect(named(render(report()))).toEqual([]);
    expect(named(render(report(), true, undefined, true))).toEqual(["enemy"]);
    expect(named(render(report({ kind: "escort" })))).toEqual(["ally"]);
  });

  it("les règles se lisent sous les icônes", () => {
    expect(render(report({ kind: "hunt" }))).toMatch(/<p>Une chasse réussit/);
  });
});
