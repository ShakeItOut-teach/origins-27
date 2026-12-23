import {
  DAY_MS,
  applyOrder,
  createPlayer,
  humanCard,
  isAlly,
  modifierPercent,
  nearRivals,
  partyOf,
  withCrowd,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { outOfReach } from "../game/blocked";
import { duel } from "../game/sorties.fixture";
import { translate } from "../game/text";
import { SheetLead } from "../game/sheetLead";
import { guardText } from "../game/cutText";
import { rivalFight } from "../game/targetForecast";
import { MARK_SELECTORS } from "../game/tutorialMarks";
import { RivalSheet } from "./RivalSheet";
import { RivalsView } from "./RivalsView";
import { SheetFrame } from "./SheetFrame";

/**
 * Demande du propriétaire du 10/12/2026 : le tuto « Attaquer un rival » le menait vers son plus
 * proche voisin, devenu son allié, qu'on ne peut pas attaquer. « Il faut éviter de proposer cela
 * dans ce cas. »
 */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 12 * DAY_MS;

/** Un joueur entré dans l'alliance de son plus proche voisin, ses Jonctions bâties (ADR 0104). */
function allied(): PlayerState {
  const start = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  const base: PlayerState = {
    ...start,
    tier: 9,
    organelles: { ...start.organelles, junctions: 1 },
  };
  const banner = nearRivals(base).find((rival) => rival.banner !== null)?.banner;
  if (banner === undefined || banner === null) throw new Error("un voisin à bannière attendu");
  const joined = applyOrder(base, { type: "joinAlliance", banner }, NOW);
  if (!joined.ok) throw new Error(`entrée refusée : ${joined.error}`);
  return joined.state;
}

/** Le joueur allié, avec en plus une espèce humaine du palier 5 parmi ses voisins non alliés. */
function besideYoung(): { state: PlayerState; young: string } {
  const state = allied();
  const near = nearRivals(state).find((rival) => !isAlly(state, rival));
  if (near === undefined) throw new Error("un voisin non allié attendu");
  const born = createPlayer(8, SEASON, NOW, { worldSeed: 27, slot: Number(near.id.slice(2)) });
  const card = humanCard({ ...born, tier: 5, troops: partyOf({ hunter: 20 }), shieldUntil: 0 });
  return {
    state: withCrowd(state, { cards: [card] }),
    young: near.id,
  };
}

/** Les rivaux de la liste, avec leur classe, dans l'ordre de l'écran. */
function buttons(html: string): { id: string; classes: string[] }[] {
  return [
    ...html.matchAll(/<button type="button" class="([^"]*)" data-testid="rival-([^"]+)"/g),
  ].map((match) => ({ id: match[2] ?? "", classes: (match[1] ?? "").split(" ") }));
}

describe("les rivaux montrés par les tutos", () => {
  it("un allié est marqué dans la liste, et le tuto ne le vise jamais", () => {
    const state = allied();
    const html = renderToStaticMarkup(
      createElement(RivalsView, { state, lang: "fr", onOrder: () => false }),
    );
    const list = buttons(html);
    const rivals = nearRivals(state);
    expect(list.map((button) => button.id)).toEqual(rivals.map((rival) => rival.id));
    expect(rivals.some((rival) => isAlly(state, rival))).toBe(true);
    expect(rivals.some((rival) => !isAlly(state, rival))).toBe(true);
    for (const rival of rivals) {
      const classes = list.find((button) => button.id === rival.id)?.classes ?? [];
      expect(classes.includes("is-out")).toBe(isAlly(state, rival));
    }
    // Le repère des tutos « Attaquer » et « Espionner » écarte ces boutons-là.
    expect(MARK_SELECTORS.rival).toContain(":not(.is-out)");
    expect(MARK_SELECTORS.rival).toMatch(/^button\.rival/);
  });

  // 10/12/2026 : « Même problème si le joueur n'est pas attaquable car trop jeune. »
  it("une espèce humaine trop jeune est marquée elle aussi, comme tout rival hors d'atteinte", () => {
    const { state, young } = besideYoung();
    const html = renderToStaticMarkup(
      createElement(RivalsView, { state, lang: "fr", onOrder: () => false }),
    );
    const list = buttons(html);
    const rivals = nearRivals(state);
    const human = rivals.find((rival) => rival.id === young);
    expect(human?.human).toBe(true);
    expect(list.find((button) => button.id === young)?.classes).toContain("is-out");
    for (const rival of rivals) {
      const classes = list.find((button) => button.id === rival.id)?.classes ?? [];
      expect(classes.includes("is-out")).toBe(outOfReach(state, rival));
    }
  });
});

describe("la fiche d'un rival passe par le dialogue commun (F-12, G-17)", () => {
  it("titre relié au nom du rival, croix ronde au trait, aucun « × »", () => {
    const state = allied();
    const rival = nearRivals(state).find((one) => !isAlly(state, one));
    if (rival === undefined) throw new Error("un voisin non allié attendu");
    const html = renderToStaticMarkup(
      createElement(RivalSheet, {
        state,
        rival,
        lang: "fr",
        onOrder: () => false,
        onClose: () => undefined,
      }),
    );
    const labelled = /role="dialog"[^>]*aria-labelledby="([^"]+)"/.exec(html)?.[1];
    expect(labelled).toBeDefined();
    expect(html).toMatch(new RegExp(`<h2 id="${labelled ?? "-"}">[^]*?${rival.name}[^]*?</h2>`));
    expect(html).toContain('data-testid="glyph-close"');
    expect(html).toContain('data-testid="dialog-backdrop"');
    expect(html).not.toContain("×");
  });
});

describe("la fiche d'un rival pendant l'attaque", () => {
  it("bulle attrapée : la fiche dit « Au combat » jusqu'à l'heure du combat", () => {
    const state = duel({ struck: true });
    const [attack] = state.sorties;
    if (attack?.type !== "raid") throw new Error("attaque attendue");
    const rival = nearRivals(state).find((one) => one.id === attack.rival);
    if (rival === undefined) throw new Error("rival attendu");
    const sheet = (now: number): string =>
      renderToStaticMarkup(
        createElement(RivalSheet, {
          state: { ...state, now },
          rival,
          lang: "fr",
          onClose: () => undefined,
          onOrder: () => false,
        }),
      );
    const fighting = sheet(attack.arrivesAt + 1000);
    expect(fighting).toContain(translate("fr", "state.fighting"));
    expect(fighting).not.toContain('data-testid="rival-strike"');
    expect(fighting).not.toContain('data-testid="rival-cancel"');
    expect(sheet(attack.resolveAt)).toContain(translate("fr", "versus.waiting"));
  });
});

describe("la garde d'un rival : le même chiffre dans la liste, la tête de sa fiche et sa prévision", () => {
  /** Le joueur allié, un héros offensif en plus : un bonus d'attaque. */
  const boosted = (): PlayerState => {
    const base = allied();
    const one = { level: 1, stars: 0, absorbed: 0 };
    return {
      ...base,
      heroes: { ...base.heroes, owned: { "heros-limule": one }, offense: "heros-limule" },
    };
  };

  it("avec un bonus d'attaque, la liste montre la garde que la prévision affronte", () => {
    const state = boosted();
    expect(modifierPercent(state, "attack")).toBeGreaterThan(0);
    const html = renderToStaticMarkup(
      createElement(RivalsView, { state, lang: "fr", onOrder: () => false }),
    );
    const organisms = nearRivals(state).filter((rival) => !rival.human);
    expect(organisms.length).toBeGreaterThan(0);
    for (const rival of organisms) {
      const row = new RegExp(
        `data-testid="rival-${rival.id}"[^]*?data-testid="rival-guard"([^]*?)</strong></span>`,
      );
      const guard = rivalFight(state, rival).guard;
      expect(row.exec(html)?.[1]).toContain(`<strong>${guardText(guard, "fr")}`);
    }
  });

  it("avec un bonus d'attaque, la tête de la fiche dit la garde de la prévision (T1-51)", () => {
    const state = boosted();
    const organisms = nearRivals(state).filter((rival) => !rival.human && !isAlly(state, rival));
    expect(organisms.length).toBeGreaterThan(0);
    for (const rival of organisms) {
      const html = renderToStaticMarkup(
        createElement(RivalSheet, {
          state,
          rival,
          lang: "fr",
          onOrder: () => false,
          onClose: () => undefined,
        }),
      );
      const guard = guardText(rivalFight(state, rival).guard, "fr");
      expect(html).toMatch(new RegExp(`Garde[^\\d<"]{1,3}${guard}[<"]`));
    }
  });
});

describe("la fiche d'un rival à sa place (G-16)", () => {
  /** Le voile d'une fiche : ce qui la pose, au bas de l'écran ou de côté. */
  const veil = (html: string): string | undefined => /^<div class="([^"]*)"/.exec(html)?.[1];
  const lead = (child: ReturnType<typeof createElement>) =>
    createElement(SheetLead, { value: "tête" }, child);

  it("ouverte depuis la carte, posée comme toute fiche de la carte ; depuis la liste, comme une fiche seule", () => {
    const state = allied();
    const rival = nearRivals(state).find((near) => !isAlly(state, near));
    if (rival === undefined) throw new Error("un voisin non allié attendu");
    const sheet = createElement(RivalSheet, {
      state,
      rival,
      lang: "fr",
      onOrder: () => false,
      onClose: () => undefined,
    });
    const frame = createElement(SheetFrame, {
      title: "Proie",
      testId: "prey-sheet",
      closeLabel: "Fermer",
      onClose: () => undefined,
      children: "…",
    });
    const fromMap = veil(renderToStaticMarkup(lead(sheet)));
    const fromList = veil(renderToStaticMarkup(sheet));
    expect(fromMap).toBeDefined();
    expect(fromMap).not.toBe(fromList);
    expect(fromMap).toBe(veil(renderToStaticMarkup(lead(frame))));
    expect(fromList).toBe(veil(renderToStaticMarkup(frame)));
  });
});
