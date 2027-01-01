import { createPlayer, partyOf, partySize, raidWins } from "@o27/core";
import { createElement } from "react";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { notEnoughText } from "../game/sendText";
import { shortfall } from "../game/targetForecast";
import type * as Forecast from "../game/targetForecast";
import type { Fight, Guard } from "../game/targetForecast";
import { translate } from "../game/text";
import { readSheet } from "../game/tokenSheet.fixture";
import type { PartyPick } from "../game/useParty";
import { SendDock } from "./SendDock";

vi.mock("../game/targetForecast", async (original) => {
  const real = await original<typeof Forecast>();
  return { ...real, shortfall: vi.fn(real.shortfall) };
});

const troops = partyOf({ hunter: 20 });
const state = { ...createPlayer(1, 0, 1000), troops };

const fight = (guard: Guard): Fight => ({
  force: (party) => partySize(party) * 10,
  guard,
  bubble: { percent: 25, force: (party) => Math.floor(partySize(party) * 12.5) },
  wins: raidWins,
});

const pickOf = (hunter: number, more: Partial<PartyPick> = {}): PartyPick => ({
  party: partyOf({ hunter }),
  count: hunter,
  best: partyOf({ hunter: 11 }),
  mark: null,
  choose: () => undefined,
  take: () => undefined,
  set: () => undefined,
  sent: () => true,
  ...more,
});

const dock = (hunter: number, more: Partial<ComponentProps<typeof SendDock>> = {}): string =>
  renderToStaticMarkup(
    createElement(SendDock, {
      state,
      lang: "fr",
      pick: pickOf(hunter),
      blocked: null,
      fight: fight({ known: "exact", value: 100 }),
      label: "Chasser",
      testId: "send",
      onSend: () => undefined,
      ...more,
    }),
  );

const spy = createElement("button", { "data-testid": "spy" });

describe("le bas d'une fiche d'envoi", () => {
  it("garde exacte et victoire : la marge, la jauge, et combien partent ; ni bulle ni ajout", () => {
    const html = dock(12);
    expect(html).toContain('data-icon="won"');
    expect(html).toContain("+20");
    expect(html).toContain('data-guard="mark"');
    expect(html).toMatch(/Chasser[^]*<b>12<\/b><\/button>/);
    expect(html).not.toContain('data-testid="forecast-bubble"');
    expect(html).not.toContain('data-testid="forecast-add"');
  });

  it("il manque peu : le bouton qui l'ajoute, et la phrase qui le dit", () => {
    const html = dock(8);
    expect(html).toContain('data-icon="beaten"');
    expect(html).toMatch(/data-testid="forecast-add"><b>\+3<\/b>/);
    expect(html).toContain('data-testid="forecast-missing"');
  });

  it("sans combat, un groupe vide dit pourquoi, sur une ligne qui ne bouge pas", () => {
    const line = /<p[^>]*data-testid="send-empty"[^>]*>([^<]*)<\/p>/;
    expect(line.exec(dock(0, { fight: undefined }))?.[1]).toBe("Aucune cellule");
    expect(line.exec(dock(3, { fight: undefined }))?.[1]).toBe("");
    expect(dock(0)).not.toContain('data-testid="send-empty"');
    const css = readSheet("../ui/SendSheet.css");
    expect(/\.send-empty \{([^}]*)\}/.exec(css)?.[1]).toContain("min-height");
  });

  it("une note de la liste garde l'écart entre les blocs", () => {
    const css = readSheet("../ui/SendSheet.css");
    expect(css).toMatch(/\.send-scroll > \* \+ \* \{\s*margin-block: var\(--space-3\) 0;/);
    const note = /(?:^|\n)\.send-note \{([^}]*)\}/.exec(css)?.[1];
    expect(note).toContain("color");
    expect(note).not.toContain("margin");
  });

  it("la bulle ne se montre que si elle fait gagner", () => {
    const bubble = 'data-testid="forecast-bubble"';
    const near = dock(9);
    expect(near).toContain('data-icon="beaten"');
    expect(near).toContain(bubble);
    expect(near).toContain('data-icon="strike"');
    expect(near).toContain("+25\u202f%");
    expect(near).toMatch(/Si vous attrapez la bulle[^<]*Victoire prévue/);
    expect(dock(8)).not.toContain(bubble);
    const range = fight({ known: "range", low: 100, high: 140 });
    const unsure = dock(12, { fight: range });
    expect(unsure).toContain('data-icon="maybe"');
    expect(unsure).toContain(bubble);
    expect(dock(11, { fight: range })).not.toContain(bubble);
    for (const count of [0, 1, 9, 20])
      expect(dock(count, { fight: fight({ known: "report", value: 100 }) })).not.toContain(bubble);
  });

  it("la voix ne dit « toutes vos cellules filles » que si l'armée entière ne suffit pas", () => {
    const mixed: Fight = {
      ...fight({ known: "exact", value: 25 }),
      force: (party) => party.hunter * 2 + party.armored + party.swift,
    };
    const army = partyOf({ hunter: 8, armored: 10, swift: 10 });
    const third = partyOf({ hunter: 3, armored: 4, swift: 3 });
    const short = translate("fr", "cut.fore.short").split("{")[0] ?? "-";
    const unsure = translate("fr", "cut.fore.unsure").split("{")[0] ?? "-";
    const split = dock(10, {
      state: { ...state, troops: army },
      fight: mixed,
      why: notEnoughText(mixed.guard, "fr", true),
      pick: pickOf(0, { party: third, count: 10 }),
    });
    expect(split).toContain('data-icon="beaten"');
    expect(split).not.toContain('data-testid="forecast-missing"');
    expect(split).not.toContain(short);
    const weak = (guard: Guard): string =>
      dock(20, {
        fight: fight(guard),
        why: notEnoughText(guard, "fr", true),
        pick: pickOf(20, { best: null }),
      });
    expect(weak({ known: "exact", value: 900 })).toContain(short);
    const range = weak({ known: "range", low: 700, high: 900 });
    expect(range).toContain(unsure);
    expect(range).not.toContain(short);
  });

  it("ce qui manque ne se calcule qu'une fois (F-16)", () => {
    vi.mocked(shortfall).mockClear();
    dock(8);
    expect(shortfall).toHaveBeenCalledTimes(1);
    dock(0);
    expect(shortfall).toHaveBeenCalledTimes(1);
  });

  it("contre un joueur jamais espionné, la force du groupe ne se montre pas", () => {
    const html = dock(12, { fight: fight({ known: "none" }) });
    expect(html).not.toContain('data-testid="forecast-duel"');
    expect(html).not.toContain("<b>120</b>");
    expect(html).toContain("Garde inconnue");
    expect(dock(12)).toContain('data-testid="forecast-duel"');
  });

  it("garde estimée : une plage hachurée, et aucune marge annoncée comme sûre", () => {
    const html = dock(12, { fight: fight({ known: "range", low: 100, high: 140 }) });
    expect(html).toContain('data-guard="range"');
    expect(html).toContain('data-icon="maybe"');
    expect(html).not.toContain("+20");
  });

  it("sûr de gagner, même au pire de la plage : la marge comptée sur ce pire", () => {
    const html = dock(16, { fight: fight({ known: "range", low: 100, high: 140 }) });
    expect(html).toContain('data-icon="won"');
    expect(html).toContain("+20");
  });

  it("de grands nombres s'abrègent à l'écran, et la voix les dit en entier", () => {
    const many = { state: { ...state, troops: partyOf({ hunter: 2000 }) } };
    const html = dock(1500, { ...many, fight: fight({ known: "exact", value: 12_340 }) });
    expect(html).toContain("<b>15k</b>");
    expect(html).toContain(">12,3k</b>");
    expect(html).toMatch(/Garde 12\s340</);
  });

  it("garde inconnue : ni jauge ni marge", () => {
    const html = dock(12, { fight: fight({ known: "none" }) });
    expect(html).not.toContain('data-testid="forecast-gauge"');
    expect(html).toContain('data-icon="spy"');
  });

  it("espionner d'abord passe devant l'ajout, et derrière quand la garde est connue", () => {
    const first = dock(8, { spy: { first: true, button: spy } });
    expect(first).toContain('data-testid="spy"');
    expect(first).not.toContain('data-testid="forecast-add"');
    const after = dock(8, { spy: { first: false, button: spy } });
    expect(after).toContain('data-testid="forecast-add"');
    expect(after).not.toContain('data-testid="spy"');
    expect(dock(12, { spy: { first: false, button: spy } })).toContain('data-testid="spy"');
  });

  it("rien à espionner : l'ajout reste", () => {
    const html = dock(8, { spy: { first: true, button: null } });
    expect(html).toContain('data-testid="forecast-add"');
  });

  it("empêché : la raison à la place de la prévision, le bouton éteint et sans nombre", () => {
    const html = dock(12, { blocked: { text: "Pas maintenant.", testId: "why" } });
    expect(html).toContain('data-testid="why">Pas maintenant.<');
    expect(html).not.toContain('data-testid="forecast"');
    expect(html).toMatch(/disabled=""[^>]*data-testid="send">Chasser<\/button>/);
  });

  it("aucune cellule choisie : le bouton est éteint, et la prévision le dit", () => {
    const html = dock(0);
    expect(html).toMatch(/disabled=""[^>]*data-testid="send"/);
    expect(html).toContain("Aucune cellule");
  });

  it("un envoi sans combat n'a ni prévision ni ajout", () => {
    const html = dock(3, { fight: undefined });
    expect(html).not.toContain('data-testid="forecast"');
    expect(html).not.toContain('data-testid="forecast-add"');
  });
});
