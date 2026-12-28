import type * as React from "react";
import { createElement } from "react";
import type { ComponentProps, ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { createQuestTrip } from "../game/questTrip";
import { declared } from "../game/sheetRules";
import { readSheet } from "../game/tokenSheet.fixture";
import { elementTier } from "../game/unlock";
import { walk } from "./heldHooks.fixture";
import { QuestTripEntry } from "./QuestTripEntry";
import { SettingsMenu } from "./SettingsMenu";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const TIER = elementTier("dailyQuests");
const nothing = (): void => undefined;

describe("le réglage « Me mener au coffre d'une quête finie » (ADR 0239)", () => {
  it("n'existe pas avant les quêtes du jour (F-03)", () => {
    const html = (tier: number): string =>
      renderToStaticMarkup(
        createElement(QuestTripEntry, { lang: "fr", tier, trip: createQuestTrip(null) }),
      );
    expect(html(TIER - 1)).toBe("");
    expect(html(TIER)).toContain("Me mener au coffre d’une quête finie");
  });

  it("activé au départ ; un toucher le coupe, un autre le rallume, sous un nom qui ne change pas", () => {
    const trip = createQuestTrip(null);
    const live = mountLive(QuestTripEntry, { lang: "fr", tier: TIER, trip });
    const button = () => (live.tree() as ReactElement<ComponentProps<"button">>).props;
    const said = (): string => renderToStaticMarkup(live.tree() as ReactElement);
    const label = button()["aria-labelledby"];
    expect(button()["aria-pressed"]).toBe(true);
    expect(said()).toContain(">Activé<");
    button().onClick?.({} as never);
    expect(trip.get().on).toBe(false);
    expect(button()["aria-pressed"]).toBe(false);
    expect(said()).toContain(">Coupé<");
    expect(button()["aria-labelledby"]).toBe(label);
    expect(said()).toContain(`id="${String(label)}">Me mener`);
    button().onClick?.({} as never);
    expect(trip.get().on).toBe(true);
  });

  it("l'état garde un pas de l'échelle après le nom (G-44), en graisse de texte (G-41)", () => {
    const css = readSheet("../ui/SettingsEntries.css");
    expect(declared(css, ".settings-entry-state", "margin-left")).toBe("var(--space-3)");
    expect(declared(css, ".settings-entry-state", "font-weight")).toBe("400");
  });

  it("est rangé dans le menu des Réglages, à son palier", () => {
    const tree = SettingsMenu({
      community: null,
      installer: { passage: null, mode: () => "menu", subscribe: () => nothing, install: nothing },
      lang: "fr",
      tier: TIER,
      guard: { stats: null, cheat: null, names: null },
      onSwitchLang: nothing,
      onPanel: nothing,
    });
    expect(walk(tree).find((one) => one.type === QuestTripEntry)?.props).toEqual({
      lang: "fr",
      tier: TIER,
    });
  });
});
