import {
  applyOrder,
  createPlayer,
  DAY_MS,
  foePower,
  huntForce,
  partyOf,
  preyOffer,
} from "@o27/core";
import type { PlayerState, Prey } from "@o27/core";
import { STRONG_AGAINST, TROOP_IDS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cutTargets } from "../game/cutTargets";
import { signed } from "../game/facts";
import { allied, neighbour } from "../game/neighbours.fixture";
import { justEnough } from "../game/targetForecast";
import type * as Forecast from "../game/targetForecast";
import { translate } from "../game/text";
import type * as Legend from "../game/useLegend";
import { PreySheet } from "./PreySheet";
import { RivalSheet } from "./RivalSheet";

vi.mock("../game/targetForecast", async (original) => {
  const real = await original<typeof Forecast>();
  return { ...real, justEnough: vi.fn(real.justEnough) };
});

const legend = vi.hoisted(() => ({ open: false }));
vi.mock("../game/useLegend", async (original) => {
  const real = await original<typeof Legend>();
  return {
    useLegend: (gesture: Parameters<typeof real.useLegend>[0]) => ({
      ...real.useLegend(gesture),
      open: legend.open,
    }),
  };
});

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 5 * DAY_MS;
const ARMY = partyOf(Object.fromEntries(TROOP_IDS.map((id) => [id, 20])));
const base: PlayerState = {
  ...createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 }),
  tier: 9,
  energy: 100,
  troops: ARMY,
};

function anyPrey(): Prey {
  const layers = { prey: true, world: false, predators: false };
  const found = cutTargets(base, layers).find((target) => target.kind === "prey");
  if (found?.kind !== "prey") throw new Error("une proie attendue");
  return found.prey;
}

const PREY = anyPrey();
const hunt = (party: typeof ARMY) => ({ type: "sendHunt" as const, prey: PREY.id, party });

const sheet = (state: PlayerState, more: { name?: string; level?: number } = {}): string =>
  renderToStaticMarkup(
    createElement(PreySheet, {
      state,
      lang: "fr",
      target: PREY,
      offerOf: (led) => preyOffer(PREY, led),
      title: "Proie",
      order: hunt,
      onClose: () => undefined,
      onOrder: () => true,
      ...more,
    }),
  );

const strong = TROOP_IDS.find((id) => STRONG_AGAINST[id] === PREY.kind) ?? "hunter";
const flat = TROOP_IDS.find((id) => STRONG_AGAINST[id] !== PREY.kind) ?? "hunter";
const COUNTER = `data-testid="party-counter-${strong}"`;
const WEAK_POINT = translate("fr", "label.weaknessIs");

describe("la fiche d'une proie", () => {
  it("la fiche d'une proie, avec le vrai moteur : victoire, marge, « Juste assez » allumé", () => {
    const html = sheet(base);
    const margin = huntForce(ARMY, PREY.kind, false) - foePower(base, preyOffer(PREY, base).power);
    expect(margin).toBeGreaterThan(0);
    expect(html).toContain('data-testid="forecast"');
    expect(html).toContain('data-icon="won"');
    expect(html).toContain(signed("fr", margin));
    const just = /<button[^>]*data-testid="forecast-just"[^>]*>/.exec(html)?.[0];
    expect(just).toBeDefined();
    expect(just).not.toContain("disabled");
  });

  it("la proie que craint la cible se lit sur les lignes ; la phrase ne revient que sans cellule forte", () => {
    const both = sheet(base);
    expect(both).toContain(COUNTER);
    expect(both).not.toContain(WEAK_POINT);
    const lacking = sheet({ ...base, troops: partyOf({ [flat]: 20 }) });
    expect(lacking).not.toContain('data-testid="party-counter-');
    expect(lacking).toContain(WEAK_POINT);
    const moving = { ...base, move: { x: 3, y: 4, startsAt: NOW - 1, arrivesAt: NOW + 60_000 } };
    expect(sheet(moving)).toContain(WEAK_POINT);
  });
});

describe("une marche éteinte à l'envoi", () => {
  const picked = (html: string, march: number): string =>
    new RegExp(`<button[^>]*data-testid="march-pick-${String(march)}".*?</button>`, "s").exec(
      html,
    )?.[0] ?? "";
  const why = (html: string): string => /data-testid="march-why">([^<]*)</.exec(html)?.[1] ?? "";
  const rivalSheet = (state: PlayerState): string =>
    renderToStaticMarkup(
      createElement(RivalSheet, {
        ...{ state, rival: neighbour(state), lang: "fr" as const },
        ...{ onClose: () => undefined, onOrder: () => true },
      }),
    );
  const away = (start: PlayerState): PlayerState => {
    const other = cutTargets(start, { prey: true, world: false, predators: false }).find(
      (target) => target.kind === "prey" && target.prey.id !== PREY.id,
    );
    if (other?.kind !== "prey") throw new Error("une autre proie attendue");
    const party = partyOf({ hunter: 5 });
    const order = { type: "sendHunt", prey: other.prey.id, party, march: 0 } as const;
    const gone = applyOrder(start, order, start.now);
    if (!gone.ok) throw new Error(gone.error);
    return gone.state;
  };

  it.each([
    ["une proie", base, sheet],
    ["un rival", { ...allied(), energy: 100, troops: ARMY }, rivalSheet],
  ] as const)(
    "%s : une marche vide ou partie dit à l'écran pourquoi elle est éteinte (F-03, G-13)",
    (_, start, show) => {
      const few = show({ ...start, troops: partyOf({ hunter: 2 }) });
      expect(picked(few, 3)).toMatch(/disabled="".*march-pick-count">Vide</s);
      expect(why(few)).toContain("cellules filles");
      expect(why(few)).toContain(translate("fr", "organelle.symbiosome.name"));
      const gone = show(away(start));
      expect(picked(gone, 1)).toContain('disabled=""');
      expect(why(gone)).toMatch(/^Marche 1 · En route · \d.*Prête à son retour\.$/);
      const id = /aria-describedby="([^"]+)"/.exec(picked(gone, 1))?.[1] ?? "-";
      expect(gone).toContain(`<p id="${id}"`);
      expect(picked(gone, 2)).not.toContain("aria-describedby");
      expect(show(start)).not.toContain('data-testid="march-why"');
    },
  );
});

describe("le « ? » d'une proie ne nomme que ce que sa fiche peut montrer (G-60)", () => {
  afterEach(() => {
    legend.open = false;
  });

  const names = (html: string): string[] =>
    [...html.matchAll(/data-legend="([a-zA-Z]+)"/g)].map((found) => found[1] ?? "");

  it("ni « Incertain » ni espion ; la pilule de niveau si elle est là ; rien du combat quand on ne choisit pas", () => {
    legend.open = true;
    const choosing = names(sheet(base, { name: "Proie", level: 3 }));
    expect(choosing).toEqual(expect.arrayContaining(["proteins", "level", "won", "fit", "double"]));
    expect(choosing).not.toContain("maybe");
    expect(choosing).not.toContain("spy");
    expect(names(sheet({ ...base, troops: partyOf({ [flat]: 20 }) }))).not.toContain("double");
    expect(names(sheet({ ...base, energy: 0 }))).toEqual(["proteins", "time", "energy"]);
  });
});

describe("une fiche où l'on ne choisit pas ne cherche pas « Juste assez » (F-16)", () => {
  beforeEach(() => {
    vi.mocked(justEnough).mockClear();
  });

  it("une chasse déjà partie vers cette proie : aucun calcul ; quand on choisit, un seul", () => {
    const result = applyOrder(base, hunt(partyOf({ hunter: 5 })), NOW);
    if (!result.ok) throw new Error(result.error);
    sheet(result.state);
    expect(justEnough).not.toHaveBeenCalled();
    sheet(base);
    expect(justEnough).toHaveBeenCalledTimes(1);
  });

  it("un rival sur ses gardes : aucun calcul ; quand on choisit, un seul", () => {
    const open: PlayerState = { ...allied(), energy: 100, troops: ARMY };
    const rival = neighbour(open);
    const show = (state: PlayerState): string =>
      renderToStaticMarkup(
        createElement(RivalSheet, {
          ...{ state, rival, lang: "fr" as const },
          onClose: () => undefined,
          onOrder: () => true,
        }),
      );
    show({ ...open, placeReadyAt: { [rival.id]: open.now + 3_600_000 } });
    expect(justEnough).not.toHaveBeenCalled();
    show(open);
    expect(justEnough).toHaveBeenCalledTimes(1);
  });
});
