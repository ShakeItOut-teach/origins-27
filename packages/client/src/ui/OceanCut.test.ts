import { createPlayer, DAY_MS, partyOf, preyOffer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, TROOP_IDS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { cutTargets, CUT_LIMITS } from "../game/cutTargets";
import { formatFactor } from "../game/cutText";
import { translate } from "../game/text";
import { CutMomentCard } from "./CutMomentCard";
import { CutTable } from "./CutTable";
import { OceanCut } from "./OceanCut";
import { PreySheet } from "./PreySheet";
import { TargetForecast } from "./TargetForecast";

const SEASON = 1_800_000_000_000;
const noop = (): void => undefined;
const state: PlayerState = {
  ...createPlayer(7, SEASON, SEASON + 5 * DAY_MS, { worldSeed: 27, slot: 4 }),
  tier: 9,
};
const cut = (world: boolean): string =>
  renderToStaticMarkup(
    createElement(OceanCut, {
      hidden: false,
      state,
      lang: "fr",
      showPrey: true,
      showWorld: world,
      showPredators: world,
      onOrder: () => true,
      onOpenStore: noop,
      onHome: noop,
    }),
  );
const count = (html: string, pattern: RegExp): number => html.match(pattern)?.length ?? 0;

/**
 * L'onglet Carte en v3 (ADR 0143) : « la goutte devient l'océan quand celui-ci s'ouvre au
 * joueur ». Avant, une seule zone et le monde ; après, toutes les zones, les autres joueurs, la
 * jauge et la carte du seuil.
 */
describe("la coupe de l'océan", () => {
  it("avant l'océan : la goutte, votre seule zone, sans jauge ni autres joueurs", () => {
    const html = cut(false);
    expect(count(html, /data-testid="cut-band-/g)).toBe(1);
    expect(html).toContain('data-testid="map-home"');
    expect(html).toContain('data-testid="cut-target-place"');
    expect(html).not.toContain("cut-depth");
    expect(html).not.toContain('data-testid="cut-target-rival"');
    expect(html).not.toContain("is-pvp");
  });

  it("l'océan ouvert : toutes les zones, la terre ferme en haut, et le seuil", () => {
    const html = cut(true);
    expect(count(html, /data-testid="cut-band-/g)).toBe(5);
    expect(html.indexOf('data-testid="cut-band-4"')).toBeLessThan(
      html.indexOf('data-testid="cut-band-0"'),
    );
    expect(html).toContain('data-testid="cut-target-rival"');
    expect(html).toContain('data-testid="cut-seuil"');
    expect(html).toContain("cut-depth");
  });

  it("les cartes de la coupe se lisent en icônes et chiffres (ADR 0143)", () => {
    const html = cut(true);
    // Le seuil : la zone au-dessus, sa richesse et sa garde, le bouton rond.
    const seuil = html.slice(html.indexOf('data-testid="cut-seuil"'));
    expect(seuil).toContain('data-icon="rich"');
    expect(seuil).toMatch(/aria-label="(Préparer la remontée|Voir ce qu’il faut)"/);
    expect(html).not.toContain("Remonter vers");
    // Une zone fermée : le jour où elle s'ouvre et sa richesse, sans phrase.
    expect(html).toContain('data-icon="day"');
    expect(html).not.toContain("remontez zone après zone");
  });

  it("la remontée, une récompense : la zone nommée, ses chiffres, deux boutons ronds", () => {
    const html = renderToStaticMarkup(
      createElement(CutMomentCard, {
        state: { ...state, zone: 1 },
        lang: "fr",
        moment: { type: "ascent", from: 0, to: 1 },
        onClose: noop,
        onHome: noop,
      }),
    );
    expect(html).toContain('data-icon="rise"');
    expect(html).toContain('data-icon="rich"');
    expect(html).toContain('data-icon="defense"');
    expect(html).toContain('aria-label="Explorer la zone"');
    expect(html).not.toContain(">Explorer la zone<");
    // À l'écran, le chiffre seul ; la phrase est dite à voix haute.
    const rich = formatFactor(BALANCE.ocean.zones[1]?.richPercent ?? 100, "fr");
    expect(html).toContain(
      `<b aria-hidden="true">${translate("fr", "cut.times").replace("{n}", rich)}</b>`,
    );
    expect(html).toContain(
      `<span class="cut-say">${translate("fr", "cut.ascentRich").replace("{r}", rich)}</span>`,
    );
  });

  it("les outils de l'océan n'existent qu'une fois l'océan ouvert (F-03)", () => {
    const drop = cut(false);
    for (const tool of ["zoom-in", "zoom-out", "coords-go-open", "cut-ruler"]) {
      expect(drop).not.toContain(`data-testid="${tool}"`);
    }
    const ocean = cut(true);
    for (const tool of ["zoom-in", "zoom-out", "coords-go-open", "cut-ruler"]) {
      expect(ocean).toContain(`data-testid="${tool}"`);
    }
    expect(ocean).toContain('aria-label="Agrandir"');
    expect(ocean).toContain('aria-label="Aller à…"');
  });

  it("la règle dit la distance à votre cellule, en chiffres", () => {
    const html = cut(true);
    expect(html).toContain("cut-ruler-across");
    expect(html).toContain("cut-ruler-down");
    // Un nombre, sans unité : le « ? » la dit (ADR 0143).
    expect(html).not.toMatch(/\d+ cases/);
  });

  it("chaque cible dit à voix haute qui elle est ; la couleur n'est jamais seule", () => {
    const html = cut(true);
    expect(html).toMatch(/aria-label="[^"]+, Le monde"/);
    expect(html).toContain("Légende");
    // Sous chaque nom, l'icône de son camp double sa couleur (G-57).
    expect(html).toMatch(
      /class="line-icon cut-side-icon"[^>]*data-icon="wild"|data-icon="wild"[^>]*class="[^"]*cut-side-icon/,
    );
  });

  it("l'appui long sur votre cellule s'annonce, et l'astuce le dit", () => {
    const html = cut(true);
    expect(html).toMatch(
      /aria-haspopup="menu" aria-keyshortcuts="Shift\+F10" data-testid="map-home"/,
    );
    expect(html).toContain("Gardez le doigt sur votre cellule");
  });
});

describe("la carte en tableau", () => {
  it("une ligne par cible, sa couleur doublée de l'icône de son camp, le verdict en icône", () => {
    const html = renderToStaticMarkup(
      createElement(CutTable, {
        state,
        lang: "fr",
        show: { prey: true, world: true, predators: true },
        onOpen: noop,
        onMenu: noop,
      }),
    );
    expect(count(html, /class="cut-row /g)).toBeGreaterThan(CUT_LIMITS.rival);
    expect(html).toContain('data-icon="wild"');
    expect(html).toMatch(/data-icon="(harvest|won|beaten|maybe)"/);
    // Les mots ne sont dits qu'à voix haute.
    expect(html).toContain('aria-label="Trajet"');
    expect(html).toMatch(/aria-label="[^"]*Le monde[^"]*"/);
    expect(html).not.toContain(">Trajet<");
    expect(html).not.toMatch(/>(récolte|victoire prévue|trop forte|incertain)</);
  });
});

describe("la prévision dans la fiche d'une proie", () => {
  it("contre le monde, la garde est exacte : la victoire, sa marge, et le bouton « Juste assez »", () => {
    const prey = cutTargets(state, { prey: true, world: false, predators: false }, CUT_LIMITS).find(
      (target) => target.kind === "prey",
    );
    if (prey?.kind !== "prey") throw new Error("aucune proie");
    const troops = partyOf();
    for (const id of TROOP_IDS) troops[id] = 20;
    const armed = { ...state, troops };
    const html = renderToStaticMarkup(
      createElement(PreySheet, {
        state: armed,
        lang: "fr",
        target: prey.prey,
        offer: preyOffer(prey.prey, armed),
        title: "Proie",
        order: (party) => ({ type: "sendHunt", prey: prey.id, party }),
        onClose: noop,
        onOrder: () => true,
      }),
    );
    expect(html).toContain('data-testid="prey-chance"');
    expect(html).toContain('data-icon="won"');
    expect(html).toContain('aria-label="Juste assez"');
    expect(html).toContain('data-icon="fit"');
    expect(html).not.toContain(">Juste assez<");
    expect(html).not.toContain("Prévision");
  });
});

describe("la prévision contre un autre joueur", () => {
  it("sans espionnage, sa garde est inconnue : l'œil, et rien d'autre", () => {
    const troops = partyOf();
    for (const id of TROOP_IDS) troops[id] = 5;
    const pick = {
      kept: partyOf(),
      setKept: noop,
      party: troops,
      remembered: false,
      sent: () => true,
    };
    const html = renderToStaticMarkup(
      createElement(TargetForecast, {
        state: { ...state, troops },
        lang: "fr",
        fight: {
          force: () => 40,
          guard: { known: "none" },
          bubble: { percent: 25, force: () => 50 },
        },
        pick,
        testId: "rival-chance",
        onSpy: noop,
      }),
    );
    expect(html).toContain('data-icon="spy"');
    expect(html).toContain('data-testid="forecast-spy"');
    expect(html).toContain('aria-label="Espionner d’abord"');
    expect(html).not.toContain(">Espionner d’abord<");
    expect(html).not.toContain("Juste assez");
    expect(html).not.toContain("forecast-bar");
    expect(html).not.toContain("forecast-bubble");
  });

  it("la bulle attrapée (ancien jeu) : son gain en chiffre, et le verdict qu'elle donnerait", () => {
    const troops = partyOf();
    for (const id of TROOP_IDS) troops[id] = 5;
    const pick = {
      kept: partyOf(),
      setKept: noop,
      party: troops,
      remembered: false,
      sent: () => true,
    };
    const html = renderToStaticMarkup(
      createElement(TargetForecast, {
        state: { ...state, troops },
        lang: "fr",
        fight: {
          force: () => 40,
          guard: { known: "exact", value: 45 },
          bubble: { percent: 25, force: () => 50 },
        },
        pick,
        testId: "rival-chance",
      }),
    );
    expect(html).toContain('data-testid="forecast-bubble"');
    expect(html).toContain('data-icon="strike"');
    expect(html).toContain("+25\u202F%");
    expect(html).toContain("Si vous attrapez la bulle");
    // Sans la bulle, perdu ; en l'attrapant, gagné : les deux icônes sont là.
    expect(html).toContain('data-icon="beaten"');
    expect(html).toContain('data-icon="won"');
  });
});
