import { createPlayer, gatherOffer, placeOffer, playerDeposits, visiblePlaces } from "@o27/core";
import { BALANCE, MAX_RELEASED_TIER } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { chestGains } from "../game/chestGains";
import { formatEnergy } from "../game/energyText";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { tutorialText } from "../game/tutorial";
import { updateDays, updateText } from "../game/updates";
import { Counters } from "./Counters";
import { DepositSheet } from "./DepositSheet";
import { PlaceSheet } from "./PlaceSheet";
import { TripFacts } from "./SendFact";

const NOW = 1_800_000_000_000;
const born = createPlayer(7, NOW, NOW, { worldSeed: 27, slot: 4 });
const state = { ...born, tier: 9, firstHour: null, energyAt: NOW };
const noop = (): void => undefined;
const counters = (energy: number, lang: Lang): string =>
  renderToStaticMarkup(
    createElement(Counters, {
      state: { ...state, energy },
      ...{ lang, ids: [], energy: true, power: false, fullFlash: 0, attack: null },
      t: (key) => translate(lang, key),
      purse: {
        place: { tab: "cell", rubric: "slide" },
        send: () => ({ ok: false, error: "locked" }) as const,
        onGo: noop,
      },
    }),
  );
const plain = (html: string): string => html.replace(/<svg.*?<\/svg>/g, "").replace(/<[^>]*>/g, "");

const gauge = (energy: number, lang: Lang): string => {
  return plain(
    /data-testid="counter-energy">.*?<\/div>/.exec(counters(energy, lang))?.[0] ?? "",
  ).replace(/^.*?">/, "");
};

describe("les demi-points d'énergie à l'écran (ADR 0272)", () => {
  it("un nombre entier reste entier, une demie s'écrit à la façon de la langue", () => {
    const written = (lang: Lang) => [0, 1, 2, 19, 20, 25].map((parts) => formatEnergy(parts, lang));
    expect(written("fr")).toEqual(["0", "0,5", "1", "9,5", "10", "12,5"]);
    expect(written("en")).toEqual(["0", "0.5", "1", "9.5", "10", "12.5"]);
  });

  it("le compteur : sur dix, à la demie près, et ce que donne la prochaine recharge", () => {
    expect(gauge(13, "fr")).toBe("6,5/10Énergie+0,5 · 10 min");
    expect(gauge(13, "en")).toBe("6.5/10Energy+0.5 · 10 min");
    expect(gauge(14, "fr")).toBe("\u00A0\u00A07/10Énergie+0,5 · 10 min");
    expect(gauge(BALANCE.energy.max, "fr")).toBe("\u00A010/10Énergie");
  });

  it.each(["fr", "en"] as const)(
    "le compteur garde sa largeur d'une demie à l'autre (%s)",
    (lang) => {
      const signs = (energy: number): number =>
        plain(/class="counter-value">.*?<\/span>/.exec(counters(energy, lang))?.[0] ?? "").replace(
          /^.*?">/,
          "",
        ).length;
      expect([0, 1, 13, 14, 19, 20].map(signs)).toEqual([6, 6, 6, 6, 6, 6]);
      expect([21, 24, 25].map(signs)).toEqual([7, 7, 7]);
    },
  );

  it.each([
    [BALANCE.hunt.bands[0]?.energy ?? 0, "0,5", "0.5"],
    [BALANCE.rivals.raid.energy, "1", "1"],
    [BALANCE.predators.energy, "2", "2"],
    [BALANCE.events.leviathan.energy, "3", "3"],
  ])("l'envoi, prix de %i demi-points : %s, dit aussi au lecteur d'écran", (energy, fr, en) => {
    for (const [lang, value] of [
      ["fr", fr],
      ["en", en],
    ] as const) {
      const html = renderToStaticMarkup(
        createElement(TripFacts, { state, lang, durationMs: 60_000, energy }),
      );
      expect(html).toMatch(
        new RegExp(`aria-label="${translate(lang, "label.energy")}[^"]*${value}"`),
      );
      expect(plain(html)).toMatch(new RegExp(`${value}$`));
    }
  });

  it("la fiche d'un lieu et celle d'un gisement montrent les points d'avant", () => {
    for (const place of visiblePlaces(27, 4)) {
      const html = renderToStaticMarkup(
        createElement(PlaceSheet, { state, place, lang: "fr", onClose: noop, onOrder: () => true }),
      );
      const points =
        BALANCE.expedition.bands.findIndex(({ energy }) => energy === placeOffer(place).energy) + 1;
      expect(html).toMatch(new RegExp(`data-icon="energy".*?</svg>${String(points)}</span>`));
    }
    const [deposit] = playerDeposits(state, state.now);
    if (deposit === undefined) throw new Error("gisement attendu");
    expect(gatherOffer(state, deposit, state.now).energy).toBe(4);
    const html = renderToStaticMarkup(
      createElement(DepositSheet, {
        state,
        deposit,
        lang: "fr",
        onClose: noop,
        onOrder: () => true,
      }),
    );
    expect(html).toMatch(/data-icon="energy".*?<\/svg>2<\/span>/);
  });

  it("un coffre gagné dit ses points, à la vue et à la voix", () => {
    const chest = { ...BALANCE.chests.normal, boosts: 0 };
    const [energy] = chestGains("fr", chest).filter(({ kind }) => kind === "energy");
    expect(energy?.fact.label).toBe("Énergie\u00A0: +2");
    expect(energy?.fact.parts).toMatchObject([{ text: "+2" }]);
  });

  it("l'aide garde ses chiffres : un point toutes les vingt minutes, six gardés, dix au plus", () => {
    const said = (key: Parameters<typeof translate>[1]) =>
      tutorialText(translate("fr", key), (name) => translate("fr", name));
    expect(said("faq.Energy.a")).toContain("1 toutes les 20 min");
    expect(said("faq.Auto.a")).toContain("garde 6 d’énergie et repart à 10");
  });

  it("les nouveautés : la chasse au palier 4, l'attaque au palier 5, jamais avant", () => {
    const seen = (tier: number) =>
      updateDays("fr", { tier, troopRank: 1 }).flatMap(({ ids }) => ids);
    expect(seen(3)).not.toContain("lightHunts");
    expect(seen(4)).toContain("lightHunts");
    expect(seen(4)).not.toContain("lightRaids");
    expect(seen(5)).toContain("lightRaids");
    expect(seen(MAX_RELEASED_TIER)).toContain("lightRaids");
    expect(updateText("fr", "lightHunts")).toContain("plus que 0,5 d’énergie");
    expect(updateText("fr", "lightHunts")).toContain("jusqu’à 10,");
    expect(updateText("en", "lightHunts")).toContain("only 0.5 energy");
    expect(updateText("fr", "lightHunts")).toContain("Chaque chasse affiche son prix avant");
    expect(updateText("en", "lightHunts")).toContain("Each hunt shows its price before you send");
    for (const lang of ["fr", "en"] as const)
      expect(updateText(lang, "lightHunts")).not.toMatch(/prédateur|predator/i);
    expect(updateText("fr", "lightRaids")).toContain("1 seulement");
    expect(updateText("en", "lightRaids")).toContain("only 1,");
    expect(updateText("fr", "steadyHarvest")).toContain("garde 6 d’énergie");
  });
});
