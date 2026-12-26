import { applyOrder, partyOf, partySize } from "@o27/core";
import type { PlayerState, Rival } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { allied, neighbour, withHuman } from "../game/neighbours.fixture";
import { noProbeText } from "../game/sendText";
import { PREYS, at, sent } from "../game/sorties.fixture";
import { translate } from "../game/text";
import { readSheet } from "../game/tokenSheet.fixture";
import { RivalSheet } from "./RivalSheet";

const HOUR = 3_600_000;
const base = allied();
const ready: PlayerState = {
  ...base,
  energy: 100,
  troops: partyOf({ hunter: 60 }),
  organelles: { ...base.organelles, receptor: 5 },
  spies: 2,
  spiesAt: base.now,
};
const rival = neighbour(ready);

const hunts = (troops: readonly number[]): PlayerState =>
  sent(
    ready,
    ...troops.map(
      (hunter, index) =>
        ({ type: "sendHunt", prey: at(PREYS, index), party: partyOf({ hunter }) }) as const,
    ),
  );

const sheet = (state: PlayerState, target: Rival, lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(
    createElement(RivalSheet, {
      ...{ state, rival: target, lang },
      onOrder: () => true,
      onClose: () => undefined,
    }),
  );

interface Dock {
  readonly said: string;
  readonly spy: string;
  readonly attack: string;
  readonly before: string;
}

const PARTS =
  /<div class="send-actions">(<button[^>]*data-testid="rival-spy"[^>]*>)[^]*?<\/button><div class="send-side"><p([^>]*)>([^<]*)<\/p>(<button[^>]*data-testid="rival-raid"[^>]*>)/;

function dockOf(html: string): Dock {
  const [found, spy = "", tag = "", said = "", attack = ""] = PARTS.exec(html) ?? [];
  if (found === undefined) throw new Error("la raison n'est pas du côté d'« Attaquer »");
  const id = / id="([^"]*)"/.exec(tag)?.[1] ?? "absent";
  expect(attack).toContain(`aria-describedby="${id}"`);
  expect(html.split(`id="${id}"`)).toHaveLength(3);
  expect(html.split(said)).toHaveLength(2);
  return { said, spy, attack, before: html.slice(0, html.indexOf(found)) };
}

const start = (key: TextKey, lang: "fr" | "en"): string =>
  (translate(lang, key).split("{")[0] ?? "").trim();

const safe = withHuman(ready, rival, {
  troops: partyOf({ hunter: 500 }),
  shieldUntil: ready.now + 40 * 24 * HOUR,
});
const weak = withHuman(ready, rival);

const CASES: readonly (readonly [string, PlayerState, Rival, TextKey])[] = [
  ["toutes les cellules dehors", hunts([60]), rival, "state.allOut"],
  ["trois marches, il reste des cellules", hunts([20, 20, 10]), rival, "state.sortiesFull"],
  ["trois marches, toutes dehors", hunts([20, 20, 20]), rival, "state.sortiesFull"],
  ["aucune cellule fille", { ...ready, troops: partyOf() }, rival, "state.noTroops"],
  ["sans énergie", { ...ready, energy: 0 }, rival, "state.noEnergyFor"],
  [
    "rival sur ses gardes",
    { ...ready, placeReadyAt: { [rival.id]: ready.now + HOUR } },
    rival,
    "state.rivalClosedFor",
  ],
  [
    "pendant un trajet",
    { ...ready, move: { x: 3, y: 4, startsAt: ready.now - HOUR, arrivesAt: ready.now + HOUR } },
    rival,
    "state.moving",
  ],
  ["vrai joueur protégé", safe.state, safe.rival, "versus.shielded"],
  ["vrai joueur trop faible", weak.state, weak.rival, "versus.tooWeak"],
];

describe("ce qui empêche d'attaquer ne vaut que pour « Attaquer »", () => {
  it.each(CASES)("%s : la raison est au bouton éteint, « Espionner » reste allumé", (...one) => {
    const [, state, target, key] = one;
    for (const lang of ["fr", "en"] as const) {
      const { said, spy, attack } = dockOf(sheet(state, target, lang));
      if (key !== "state.noTroops") expect(said).toContain(start(key, lang));
      expect(attack).toContain('disabled=""');
      expect(spy).not.toContain("disabled");
      expect(spy).not.toContain("aria-describedby");
    }
    const order = { type: "spyRival", rival: target.id } as const;
    expect(applyOrder(state, order, state.now).ok).toBe(true);
  });

  it("les trois marches et l'armée vide sont bien là", () => {
    const full = hunts([20, 20, 20]);
    expect(full.sorties).toHaveLength(BALANCE.sorties.places);
    expect(partySize(full.troops)).toBe(0);
  });

  it("plus de sonde aussi : sa ligne reste avant les deux, la raison reste à « Attaquer »", () => {
    const state = { ...hunts([60]), spies: 0 };
    const { said, spy, before } = dockOf(sheet(state, rival));
    expect(spy).toContain('disabled=""');
    expect(said).not.toContain(noProbeText(state, "fr"));
    expect(before).toContain(noProbeText(state, "fr"));
  });

  it("rien ne l'empêche : aucune raison, et le bouton n'en annonce pas", () => {
    const html = sheet(ready, rival);
    expect(html).not.toContain("send-why");
    expect(/<button[^>]*data-testid="rival-raid"[^>]*>/.exec(html)?.[0]).not.toContain(
      "aria-describedby",
    );
  });

  it("une marche vers ce rival : aucune raison, et « Espionner » reste allumé", () => {
    const party = partyOf({ hunter: 60 });
    const html = sheet(sent(ready, { type: "sendRaid", rival: rival.id, party }), rival);
    expect(html).not.toContain("send-why");
    expect(html).not.toContain('data-testid="rival-raid"');
    expect(html).toContain('data-testid="rival-status"');
    expect(/<button[^>]*data-testid="rival-spy"[^>]*>/.exec(html)?.[0]).not.toContain("disabled");
  });

  it("les deux boutons restent en bas, à la même place, quelle que soit la raison", () => {
    const css = readSheet("../ui/SendSheet.css");
    expect(/\.send-actions \{([^}]*)\}/.exec(css)?.[1]).toContain("align-items: end");
    expect(css).toMatch(/\.send-side,\s*\.send-actions \.send-spy:only-child \{\s*flex: 1;/);
  });
});
