import { DAY_MS, escortTrip, MICRO, partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type * as React from "react";
import { createElement } from "react";
import type { ComponentProps, ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { FeedAttack } from "../game/community";
import { mountLive } from "../game/liveHooks.fixture";
import { allied, neighbour, NOW } from "../game/neighbours.fixture";
import { formatDuration, translate } from "../game/text";
import { DefendSheet } from "./DefendSheet";
import { walk } from "./heldHooks.fixture";
import { PreySheet } from "./PreySheet";

const asked = vi.hoisted((): string[] => []);
vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  const { liveHooks } = await import("../game/liveHooks.fixture");
  return { ...real, ...liveHooks(real) };
});
vi.mock("../game/useLegend", () => ({
  useLegend: (gesture: string) => {
    asked.push(gesture);
    return { open: false, toggle: () => undefined, id: "l", button: null, panel: null };
  },
}));

const base = allied();
const LEADER = "heros-limule" as const;
const owned = { [LEADER]: { level: 1, stars: 0, experience: 0 } };
const state: PlayerState = {
  ...base,
  troops: partyOf({ hunter: 9, armored: 3 }),
  heroes: { ...base.heroes, owned, offense: LEADER },
};

const attack: FeedAttack = {
  id: "00000000-0000-4000-8000-000000000001",
  attackerSlot: 40,
  attackerName: "Vibrion",
  defenderSlot: Number(neighbour(state, true).id.slice(2)),
  defenderName: "Amande",
  attackerBanner: "a",
  defenderBanner: "b",
  arrivesAt: NOW + DAY_MS,
  resolveAt: NOW + DAY_MS,
  status: "pending",
  summary: null,
  battle: null,
  mine: false,
  aimed: false,
  helping: false,
  helpers: [],
};

type Props = ComponentProps<typeof DefendSheet>;
const props = (more: Partial<Props> = {}): Props => ({
  ...{ state, attack, lang: "fr", over: null },
  onClose: () => undefined,
  onSend: () => true,
  ...more,
});
const sheet = (more: Partial<Props> = {}): string =>
  renderToStaticMarkup(createElement(DefendSheet, props(more)));

const tag = (html: string, id: string): string =>
  new RegExp(`<[a-z]+[^>]*data-testid="${id}"[^>]*>`).exec(html)?.[0] ?? "";

describe("la fiche d'un renfort", () => {
  it("un renfort se choisit par « Tout », « 1/3 » ou les curseurs, sans prévision ni héros", () => {
    const html = sheet();
    for (const id of ["party-all", "party-third", "slider-range"])
      expect(tag(html, id)).not.toBe("");
    for (const id of ["forecast-just", "forecast", "party-leader"]) expect(tag(html, id)).toBe("");
    expect(tag(html, "defend-send")).not.toContain("disabled");
  });

  it("il part avec le groupe montré", () => {
    const sent: unknown[] = [];
    const live = mountLive(DefendSheet, props({ onSend: (party) => sent.push(party) > 0 }));
    type Any = ReactElement<Record<string, unknown>>;
    const [frame] = walk(live.tree()) as Any[];
    const [dock] = walk(frame?.props.dock) as Any[];
    const pick = dock?.props.pick as { readonly party: unknown };
    (dock?.props.onSend as () => void)();
    expect(sent).toEqual([pick.party]);
    expect(pick.party).toEqual(state.troops);
  });

  it("la durée du trajet n'est écrite qu'une fois, et l'heure du combat reste dite", () => {
    const trip = escortTrip(state, attack.defenderSlot);
    if (trip === null) throw new Error("un allié à portée attendu");
    const shown = sheet().replace(/ aria-label="[^"]*"/g, "");
    expect(shown.split(formatDuration(trip, "fr")).length - 1).toBe(1);
    expect(shown).toContain(`Combat dans ${formatDuration(DAY_MS, "fr")}`);
  });

  it("une attaque rappelée éteint l'envoi et dit pourquoi", () => {
    const over = "Vibrion a rappelé son attaque contre Amande";
    const html = sheet({ over });
    expect(tag(html, "defend-send")).toContain("disabled");
    expect(html).toMatch(new RegExp(`data-testid="defend-blocked">${over}<`));
    expect(html).not.toContain("Combat dans");
  });

  it("sans aucune cellule, le bas dit pourquoi et les raccourcis s'en vont", () => {
    const html = sheet({ state: { ...state, troops: partyOf() } });
    expect(html).toContain(translate("fr", "organelle.nursery.name"));
    expect(tag(html, "party-all")).toBe("");
  });

  it("un renfort déjà en route éteint l'envoi et ferme le choix", () => {
    const slot = attack.defenderSlot;
    const times = { startedAt: NOW, arrivesAt: NOW + DAY_MS, returnsAt: NOW + 2 * DAY_MS };
    const party = partyOf({ hunter: 1 });
    const escort = { attack: attack.id, slot, party, ...times, losses: partyOf(), held: false };
    const html = sheet({ state: { ...state, escort } });
    expect(html).toMatch(
      new RegExp(`data-testid="defend-blocked">${translate("fr", "feed.busy")}<`),
    );
    for (const id of ["party-all", "party-third", "slider-range"]) expect(tag(html, id)).toBe("");
    expect(tag(html, "defend-send")).toContain("disabled");
  });

  it("le « ? » du renfort compte son propre geste", () => {
    asked.length = 0;
    sheet();
    expect(asked).toEqual(["legendDefend"]);
    asked.length = 0;
    const prey = { id: "h:3,4", kind: "soft" as const };
    renderToStaticMarkup(
      createElement(PreySheet, {
        ...{ state, lang: "fr" as const, target: prey, title: "Proie" },
        offerOf: () => ({
          power: 1,
          proteins: MICRO,
          energy: 1,
          durationMs: 60_000,
          restMs: 60_000,
        }),
        order: (party) => ({ type: "sendHunt" as const, prey: prey.id, party }),
        onClose: () => undefined,
        onOrder: () => true,
      }),
    );
    expect(asked).toEqual(["legendForecast"]);
  });
});
