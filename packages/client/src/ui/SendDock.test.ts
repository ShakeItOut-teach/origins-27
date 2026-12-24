import { createPlayer, partyOf, partySize, raidWins } from "@o27/core";
import { createElement } from "react";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Fight, Guard } from "../game/targetForecast";
import type { PartyPick } from "../game/useParty";
import { SendDock } from "./SendDock";

const troops = partyOf({ hunter: 20 });
const state = { ...createPlayer(1, 0, 1000), troops };

const fight = (guard: Guard): Fight => ({
  force: (party) => partySize(party) * 10,
  guard,
  bubble: { percent: 25, force: (party) => Math.floor(partySize(party) * 12.5) },
  wins: raidWins,
});

const pickOf = (hunter: number): PartyPick => ({
  party: partyOf({ hunter }),
  count: hunter,
  best: null,
  mark: null,
  choose: () => undefined,
  set: () => undefined,
  sent: () => true,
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

  it("il manque peu : le bouton qui l'ajoute, et le gain de la bulle avec son verdict", () => {
    const html = dock(8);
    expect(html).toContain('data-icon="beaten"');
    expect(html).toMatch(/data-testid="forecast-add"><b>\+3<\/b>/);
    expect(html).toContain('data-testid="forecast-missing"');
    expect(html).toContain('data-testid="forecast-bubble"');
    expect(html).toContain("+25\u202f%");
    expect(html).toContain("Si vous attrapez la bulle");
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
