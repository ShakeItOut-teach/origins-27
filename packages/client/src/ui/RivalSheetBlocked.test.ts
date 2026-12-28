import { applyOrder, isAlly, nearRivals, partyOf, partySize } from "@o27/core";
import type { PlayerState, Rival } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { allied, neighbour, withHuman } from "../game/neighbours.fixture";
import { noProbeText } from "../game/sendText";
import { PREYS, at, sent } from "../game/sorties.fixture";
import { translate } from "../game/text";
import { readSheet } from "../game/tokenSheet.fixture";
import { heldLegend } from "./legend.fixture";
import { RivalSheet } from "./RivalSheet";

const legend = vi.hoisted(() => ({ open: false }));
vi.mock("../game/useLegend", () => ({ useLegend: () => heldLegend(legend.open) }));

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
  ["sans énergie", { ...ready, energy: 0, firstRaidDone: true }, rival, "state.noEnergyFor"],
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

  it("la première attaque, sans énergie : le bouton est allumé et dit qu'elle est offerte, une seule fois", () => {
    const tired = { ...ready, energy: 0 };
    const said = { fr: "Offerte", en: "Free" };
    for (const lang of ["fr", "en"] as const) {
      const html = sheet(tired, rival, lang);
      const [, tag = "", inside = ""] =
        /(<button[^>]*data-testid="rival-raid"[^>]*>)([^]*?)<\/button>/.exec(html) ?? [];
      expect(tag).not.toContain("disabled");
      expect(inside.replace(/<[^>]*>/g, "")).toContain(translate(lang, "action.raid"));
      const offer = /<small data-testid="send-offer">([^]*?)<\/small>/.exec(inside)?.[1] ?? "";
      expect(offer.replace(/<[^>]*>/g, "").trim()).toBe(`${said[lang]} 0`);
      expect(offer).toContain('data-icon="energy"');
      expect(offer).toContain('<span class="fact-text">0</span>');
      expect(offer).toMatch(new RegExp(`aria-label="${translate(lang, "label.energy")}[^"]*0"`));
    }
    const other = nearRivals(ready).find((one) => one.id !== rival.id && !isAlly(ready, one));
    if (other === undefined) throw new Error("autre rival attendu");
    const party = partyOf({ hunter: 10 });
    const later = sent(tired, { type: "sendRaid", rival: rival.id, party });
    expect(sheet(later, other)).not.toContain('data-testid="send-offer"');
    expect(sheet({ ...later, energy: 100 }, other)).not.toContain('data-testid="send-offer"');
    const busy = { ...tired, placeReadyAt: { [rival.id]: ready.now + HOUR } };
    expect(sheet(busy, rival)).not.toContain('data-testid="send-offer"');
  });

  it("l'éclair de la mention prend la couleur du texte du bouton (G-09)", () => {
    const css = readSheet("../ui/SendSheet.css");
    expect(css).toMatch(/\.send-actions small \[data-icon="energy"\] \{\s*color: inherit;/);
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

describe("ce que l'en-tête d'un rival montre (charte : une ligne de chiffres)", () => {
  afterEach(() => {
    legend.open = false;
  });

  const NAMES = {
    guard: "label.guard",
    trip: "cut.sort.trip",
    energy: "label.energy",
    probes: "label.probes",
  } as const satisfies Record<string, TextKey>;

  function headOf(state: PlayerState, target: Rival, lang: "fr" | "en"): string[] {
    const head = /<header[^>]*>([^]*?)<\/header>/.exec(sheet(state, target, lang))?.[1] ?? "";
    const spoken = [...head.matchAll(/ aria-label="([^"]*)"/g)].map((found) => found[1] ?? "");
    return Object.entries(NAMES).flatMap(([id, key]) =>
      spoken.some((label) => label.startsWith(translate(lang, key))) ? [id] : [],
    );
  }

  function legendIds(state: PlayerState, target: Rival): string[] {
    legend.open = true;
    return [...sheet(state, target).matchAll(/data-legend="([^"]*)"/g)].map(
      (found) => found[1] ?? "",
    );
  }

  it("attaque empêchée : l'en-tête ne garde que la garde et les sondes", () => {
    for (const lang of ["fr", "en"] as const)
      for (const [name, state, target] of CASES)
        expect([name, ...headOf(state, target, lang)]).toEqual([
          name,
          ...(target.human ? [] : ["guard"]),
          "probes",
        ]);
  });

  it("attaque empêchée : le « ? » ne nomme ni le trajet ni l'énergie", () => {
    for (const [, state, target] of CASES) {
      const ids = legendIds(state, target);
      expect(ids).toContain("spy");
      expect(ids).not.toContain("time");
      expect(ids).not.toContain("energy");
    }
  });

  it("attaque possible : le trajet et l'énergie sont dans l'en-tête et dans le « ? »", () => {
    for (const lang of ["fr", "en"] as const)
      expect(headOf(ready, rival, lang)).toEqual(["trip", "energy", "probes"]);
    expect(legendIds(ready, rival)).toEqual(expect.arrayContaining(["time", "energy"]));
  });
});
