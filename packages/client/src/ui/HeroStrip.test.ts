import { foePower, preyOffer, visiblePrey } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { HeroSlot, Order } from "@o27/data";
import { createElement } from "react";
import type * as React from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import * as gestures from "../game/gestures";
import { stripLegend } from "../game/heroStrip";
import { mountLive } from "../game/liveHooks.fixture";
import { LEADER, hunt, sent, troopPlayer } from "../game/sorties.fixture";
import { readSheet, ruleOf } from "../game/tokenSheet.fixture";
import { translate } from "../game/text";
import type { MarchPick } from "../game/useMarch";
import { HeroStrip } from "./HeroStrip";
import { PartyLeader } from "./PartyPicker";
import { PreySheet } from "./PreySheet";
import { SendSheet } from "./SendSheet";
import { propsOf, walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const MIXED = "heros-tiktaalik";
const HUNTER = "heros-dunkleosteus";
const grown = (level: number) => ({ level, stars: 0, experience: 0 });

function band(more: Partial<PlayerState["heroes"]> = {}): PlayerState {
  const base = troopPlayer();
  const owned = { [LEADER]: grown(3), [MIXED]: grown(3), [HUNTER]: grown(9) };
  return { ...base, heroes: { ...base.heroes, owned, defense: MIXED, ...more } };
}

const props = (
  state: PlayerState,
  onOrder: (order: Order) => boolean = () => true,
  slot: HeroSlot = "offense",
) => ({
  ...{ state, lang: "fr" as const, slot, gesture: "heroPicked" as const },
  onOrder,
});
const html = (state: PlayerState, slot?: HeroSlot): string =>
  renderToStaticMarkup(createElement(HeroStrip, props(state, undefined, slot)));
const one = (page: string, hero: string): string =>
  new RegExp(`<button[^>]*data-testid="strip-offense-${hero}".*?</button>`, "s").exec(page)?.[0] ??
  "";

interface Tap {
  readonly one: { readonly hero: string };
  readonly onPick: () => void;
}

function tap(state: PlayerState, hero: string, ok = true, slot: HeroSlot = "offense"): Order[] {
  const orders: Order[] = [];
  const live = mountLive(
    HeroStrip,
    props(
      state,
      (order) => {
        orders.push(order);
        return ok;
      },
      slot,
    ),
  );
  const found = (walk(live.tree()) as ReactElement<Partial<Tap>>[]).find(
    (node) => node.props.one?.hero === hero,
  );
  found?.props.onPick?.();
  return orders;
}

describe("la rangée des héros (conseil 62)", () => {
  it("chacun avec ce qu'il ajoute, au dixième ; celui qui mène est choisi", () => {
    const page = html(band());
    expect(page.indexOf(HUNTER)).toBeLessThan(page.indexOf(MIXED));
    expect(one(page, HUNTER)).toMatch(/\+\d+,\d\u00a0%/);
    expect(one(page, LEADER)).toContain('aria-pressed="true"');
    expect(page.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(one(page, HUNTER)).toMatch(/aria-label="Dunkleosteus, Attaque \+/);
  });

  it("celui qui garde la cellule porte une tour, et son nom le dit", () => {
    const page = html(band());
    expect(one(page, MIXED)).toContain('data-testid="strip-badge-defense"');
    expect(one(page, MIXED)).toContain("En place\u00a0: défensif");
    expect(one(page, HUNTER)).not.toContain("strip-badge");
  });

  it("celui qui est parti est éteint, avec le temps avant son retour", () => {
    const page = html(sent(band(), hunt(0)));
    expect(one(page, LEADER)).toContain('disabled=""');
    expect(one(page, LEADER)).toContain('data-testid="strip-badge-homeward"');
    expect(one(page, LEADER)).toMatch(/hero-strip-value">[^<]*\d+ ?.?(s|min)/);
    expect(page).not.toContain('aria-pressed="true"');
  });

  it("un toucher envoie l'ordre du serveur, et se compte quand il passe", () => {
    const noted = vi.spyOn(gestures, "noteGesture").mockImplementation(() => undefined);
    expect(tap(band(), HUNTER)).toEqual([{ type: "assignHero", slot: "offense", hero: HUNTER }]);
    expect(noted).toHaveBeenCalledWith("heroPicked");
    noted.mockClear();
    tap(band(), HUNTER, false);
    expect(noted).not.toHaveBeenCalled();
    noted.mockRestore();
  });

  it("une marche choisie à l'envoi : le héros parti reste éteint", () => {
    const state = sent(band(), hunt(0));
    const march = { index: 1, lead: null } as unknown as MarchPick;
    const page = renderToStaticMarkup(
      createElement(PartyLeader, { state, lang: "fr", onOrder: () => true, march }),
    );
    expect(one(page, LEADER)).toContain('disabled=""');
    expect(one(page, HUNTER)).not.toContain('disabled=""');
    const planned = { ...props(state), lead: null, onLead: () => undefined, planned: true };
    const setting = renderToStaticMarkup(createElement(HeroStrip, planned));
    expect(one(setting, LEADER)).not.toContain('disabled=""');
  });

  it("à la Paroi, toucher le défenseur en place le retire ; à l'envoi, toucher le meneur ne fait rien", () => {
    const noted = vi.spyOn(gestures, "noteGesture").mockImplementation(() => undefined);
    expect(tap(band(), MIXED, true, "defense")).toEqual([
      { type: "assignHero", slot: "defense", hero: null },
    ]);
    expect(tap(band(), LEADER)).toEqual([]);
    expect(noted).not.toHaveBeenCalled();
    noted.mockRestore();
  });

  it("la prévision suit : la garde à battre baisse avec un meneur plus fort", () => {
    const weak = band();
    const strong = band({ offense: HUNTER });
    expect(foePower(strong, 100_000)).toBeLessThan(foePower(weak, 100_000));
  });

  it("le « ? » nomme les petites marques qui se montrent, et rien d'autre (G-60)", () => {
    const ids = (state: PlayerState) =>
      stripLegend("fr", state, "offense").map((entry) => entry.id);
    expect(ids(band())).toEqual(["defense"]);
    expect(ids(sent(band({ defense: null }), hunt(0)))).toEqual(["homeward"]);
    expect(ids(band({ defense: null }))).toEqual([]);
  });

  it("le « ? » nomme chaque icône que la rangée dessine, aux deux places (G-60)", () => {
    const mover = { "heros-ichtyosaure": grown(4), [MIXED]: grown(3), [LEADER]: grown(3) };
    const cases: readonly (readonly [PlayerState, HeroSlot, readonly string[]])[] = [
      [band(), "offense", ["defense"]],
      [sent(band(), hunt(0)), "offense", ["defense", "homeward"]],
      [band({ owned: mover, defense: null }), "offense", ["route"]],
      [band({ owned: mover, offense: MIXED, defense: null }), "defense", ["attack", "route"]],
    ];
    for (const [state, slot, icons] of cases) {
      const drawn = [...html(state, slot).matchAll(/data-icon="([^"]+)"/g)].map(([, id]) => id);
      const named = stripLegend("fr", state, slot).map((entry) => entry.id);
      expect([...new Set(drawn)].sort()).toEqual([...icons]);
      expect([...named].sort()).toEqual([...icons]);
    }
  });

  it("dans la fiche d'une proie, la tour n'a qu'une ligne : sa garde, et ce que vide le choix", () => {
    const state = band();
    const [target] = visiblePrey(state.worldSeed, state.slot);
    if (target === undefined) throw new Error("aucune proie");
    const sheet = mountLive(PreySheet, {
      ...{ state, target, lang: "fr", title: "proie", offerOf: () => preyOffer(target, state) },
      order: (party) => ({ type: "sendHunt", prey: target.id, party }),
      ...{ onClose: () => undefined, onOrder: () => true },
    });
    const entries = propsOf(sheet.tree(), SendSheet)?.entries() ?? [];
    const towers = entries.filter(
      ({ icon }) => icon !== null && icon.kind === "line" && icon.name === "defense",
    );
    expect(towers).toHaveLength(1);
    expect(towers[0]?.text).toContain(translate("fr", "cut.icon.guard"));
    expect(towers[0]?.text).toContain(translate("fr", "legend.heroGuards"));
    expect(new Set(entries.map((entry) => entry.id)).size).toBe(entries.length);
  });

  it("à la souris, une rangée courte ne s'étire pas à côté d'une longue", () => {
    const [, mouse = ""] = readSheet("../ui/HeroStrip.css").split("@media (hover: hover)");
    expect(mouse).toContain("flex-wrap: wrap");
    expect(mouse).toContain("align-content: flex-start");
  });

  it("le médaillon répond à l'appui et au survol, pas celui d'un héros parti (G-10, G-12)", () => {
    expect(one(html(band()), HUNTER)).toContain('class="glyph-button hero-strip-one"');
    const css = readSheet("../ui/HeroStrip.css");
    expect(css).toMatch(
      /@media \(hover: hover\) \{\s*\.hero-strip-one:hover:not\(:disabled\) \{\s*background: var\(--raised\);/,
    );
  });

  it("chaque médaillon fait au moins 44 px pour le doigt (G-48)", () => {
    const rule = ruleOf(readSheet("../ui/HeroStrip.css"), ".hero-strip-one");
    expect(rule).toContain("max(56px, 22%)");
    expect(rule).toContain("min-height: 72px");
  });
});
