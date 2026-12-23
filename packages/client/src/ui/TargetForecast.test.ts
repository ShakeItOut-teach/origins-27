import { partyOf, preyOffer, raidWins } from "@o27/core";
import type { Party } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import { createElement } from "react";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { cutTargets, TABLE_LIMITS } from "../game/cutTargets";
import { state } from "./mapView.fixture";
import { PreySheet } from "./PreySheet";
import { TargetForecast } from "./TargetForecast";

type Forecast = ComponentProps<typeof TargetForecast>;

const noop = (): void => undefined;

function army(each: number): Party {
  const troops = partyOf();
  for (const id of TROOP_IDS) troops[id] = each;
  return troops;
}

function rivalForecast(guard: Forecast["fight"]["guard"], onSpy?: () => void): string {
  const troops = army(5);
  return renderToStaticMarkup(
    createElement(TargetForecast, {
      state: { ...state, troops },
      lang: "fr",
      fight: {
        force: () => 40,
        guard,
        bubble: { percent: 25, force: () => 50 },
        wins: raidWins,
      },
      pick: { kept: partyOf(), setKept: noop, party: troops, remembered: false, sent: () => true },
      testId: "rival-chance",
      ...(onSpy && { onSpy }),
    }),
  );
}

describe("la prévision dans la fiche d'une proie", () => {
  it("la garde du monde est exacte : la victoire prévue et le bouton « Juste assez »", () => {
    const show = { prey: true, world: false, predators: false };
    const prey = cutTargets(state, show, TABLE_LIMITS).find((target) => target.kind === "prey");
    if (prey?.kind !== "prey") throw new Error("aucune proie");
    const armed = { ...state, troops: army(20) };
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
    const html = rivalForecast({ known: "none" }, noop);
    expect(html).toContain('data-icon="spy"');
    expect(html).toContain('data-testid="forecast-spy"');
    expect(html).toContain('aria-label="Espionner d’abord"');
    expect(html).not.toContain(">Espionner d’abord<");
    expect(html).not.toContain("Juste assez");
    expect(html).not.toContain('data-testid="forecast-duel"');
    expect(html).not.toContain('data-testid="forecast-bubble"');
  });

  it("la bulle attrapée : son gain en chiffre, et le verdict qu'elle donnerait", () => {
    const html = rivalForecast({ known: "exact", value: 45 });
    expect(html).toContain('data-testid="forecast-duel"');
    expect(html).toContain('data-testid="forecast-bubble"');
    expect(html).toContain('data-icon="strike"');
    expect(html).toContain("+25\u202F%");
    expect(html).toContain("Si vous attrapez la bulle");
    expect(html).toContain('data-icon="beaten"');
    expect(html).toContain('data-icon="won"');
  });
});
