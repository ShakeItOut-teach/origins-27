import { withCrowd } from "@o27/core";
import type { HumanCard, PlayerState } from "@o27/core";
import type * as React from "react";
import { createElement } from "react";
import type { ComponentProps, ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Friends } from "../game/friendDesk";
import type { FriendDesk } from "../game/friendDesk";
import { sharedFriendsBook } from "../game/friendsBook";
import { humanCard } from "../game/human.fixture";
import { takeFreshFocus } from "../game/mapFocus";
import { forgetHiddenNames, hideName } from "../game/nameVeil";
import { allied } from "../game/neighbours.fixture";
import { PageFrame } from "../game/pageFrame";
import { createPlayedLink } from "../game/playedLink";
import { NameReports } from "../game/reportDesk";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { answersIn, mountLive } from "../game/liveHooks.fixture";
import { EndFriendship } from "./EndFriendship";
import { FriendAction } from "./FriendAction";
import { propsOf, walk } from "./heldHooks.fixture";
import { PlayerCard, PlayerSpecies } from "./PlayerCard";
import { PlayerSheet } from "./PlayerSheet";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});
const noted = vi.hoisted(() => vi.fn());
vi.mock("../game/gestures", () => ({ noteGesture: noted }));

const state = allied();
const card: HumanCard = {
  ...humanCard(12, "krk"),
  zone: 0,
  x: 31,
  y: -44,
  portrait: { figure: "tyrannosaur", water: "cobalt", outline: "ferns" },
};

const at = (tier: number, ...cards: HumanCard[]): PlayerState => ({
  ...withCrowd(state, { cards }),
  tier,
});

const noop = (): void => undefined;

const sheet = (from: PlayerState, slot = 12, lang: Lang = "fr"): string =>
  renderToStaticMarkup(
    createElement(
      PageFrame.Provider,
      { value: true },
      createElement(PlayerSheet, { state: from, lang, slot, onClose: noop }),
    ),
  );

const shown = (html: string): string[] =>
  [...html.matchAll(/data-testid="player-([a-z]+)"/g)].flatMap(([, name]) => name ?? []);

beforeEach(() => {
  noted.mockClear();
  takeFreshFocus();
});

afterEach(() => {
  forgetHiddenNames();
  vi.unstubAllGlobals();
});

describe("la fiche d'un joueur (ADR 0193)", () => {
  it("sous un nom choisi, l'espèce en petit ; sans nom choisi, une seule ligne", () => {
    const named = { ...card, name: "Mirtal", species: "Lycocaris pelagica" };
    const html = sheet(at(9, named));
    expect(html).toMatch(/<h2[^>]*>Mirtal<\/h2><p class="player-species"[^>]*>Lycocaris pelagica</);
    expect(shown(sheet(at(9, card)))).not.toContain("species");
  });

  it("ouverte depuis un onglet, c'est une fenêtre à part, qu'on ferme (F-12, G-17)", () => {
    const html = sheet(at(9, card));
    expect(html).toMatch(/role="dialog"[^>]*aria-modal="true"/);
    expect(html).toContain('data-testid="glyph-close"');
    expect(html).toMatch(/<h2[^>]*>Ragophe<\/h2>/);
  });

  it("aux paliers 4, 6 et 9, elle ne montre que ce qui est ouvert (F-03)", () => {
    expect(shown(sheet(at(4, card)))).toEqual(["sheet", "face"]);
    expect(shown(sheet(at(6, card)))).toEqual(["sheet", "face", "zone", "map"]);
    expect(shown(sheet(at(9, card)))).toEqual(["sheet", "face", "zone", "banner", "map"]);
    expect(sheet(at(4, card))).not.toMatch(/Abysses|Kraken/);
  });

  it("un robot s'appelle par son numéro, et sa fiche le dit en toutes lettres", () => {
    const html = sheet(at(6));
    expect(html).toMatch(/<h2[^>]*>Spécimen\u00A013<\/h2>/);
    expect(html).toContain('data-testid="player-robot">Cellule du jeu, pas un joueur</span>');
    expect(shown(html)).toEqual(["sheet", "face", "robot", "zone", "map"]);
    const english = sheet(at(4), 12, "en");
    expect(english).toMatch(/<h2[^>]*>Specimen\u00A013<\/h2>/);
    expect(english).toContain("A cell of the game, not a player");
  });

  it("la bannière s'écrit sans marque d'allié ou d'ennemi", () => {
    const mine = state.alliance?.banner;
    if (mine === undefined) throw new Error("une bannière attendue");
    const html = sheet(at(9, { ...card, banner: mine }));
    expect(html).toContain(translate("fr", `banner.${mine}.name`));
    expect(html).not.toContain("data-relation");
  });

  it("jamais de bouton d'attaque ni d'espionnage (ADR 0187)", () => {
    const html = sheet(at(12, card));
    expect(html).not.toMatch(/Attaquer|Espionner/);
    expect(html.match(/<button/g)).toHaveLength(3);
  });

  it("le portrait dit sa figure à voix haute, sans niveau ni étoiles", () => {
    expect(sheet(at(9, card))).toMatch(/role="img" aria-label="Tyrannosaure[^"]*"/);
    const hero = { ...card, portrait: { ...card.portrait, figure: "heros-megalodon" } } as const;
    expect(sheet(at(9, hero))).toMatch(/role="img" aria-label="Mégalodon"/);
    expect(sheet(at(9, hero))).not.toMatch(/niveau|étoile/i);
  });

  it("« Voir sur la carte » demande sa case, compte le geste et ferme la fiche", () => {
    const close = vi.fn();
    const live = mountLive(PlayerSheet, {
      ...{ state: at(9, card), lang: "fr" as const, slot: 12, onClose: close },
    });
    const inner = propsOf(live.tree(), PlayerCard);
    if (inner === null) throw new Error("fiche absente");
    const button = walk(PlayerCard(inner)).find(
      ({ props }) => (props as { "data-testid"?: string })["data-testid"] === "player-map",
    );
    (button?.props as { onClick: () => void }).onClick();
    expect(takeFreshFocus()).toEqual({ spot: { x: 31, y: -44 }, marked: true, id: "o:12" });
    expect(noted.mock.calls).toEqual([["playerMap"]]);
    expect(close).toHaveBeenCalledOnce();
  });

  const stranger = { state: at(9, card), lang: "fr" as const, slot: 12, onClose: noop };
  const met = (more: Partial<ComponentProps<typeof PlayerSheet>> = {}) => ({
    ...{ ...stranger, friend: { id: 4 }, ...more },
  });
  const HIM = { id: 4, name: "Ragophe", portrait: null, slot: 12 };
  const desk = (up: () => boolean, isAsking = false): FriendDesk => ({
    clock: () => 0,
    ask: (request) => {
      const lists = { friends: isAsking ? [] : [HIM], requests: isAsking ? [HIM] : [] };
      const page = { code: "K7PM2Q", counted: 0, chests: 0, news: [], sent: [], ...lists };
      if ("repondre" in request) return Promise.resolve(Response.json({ answered: "friend" }));
      return "finir" in request || up()
        ? Promise.resolve(Response.json(page))
        : Promise.reject(new Error("coupure"));
    },
    store: {
      ...{ friendPageAsked: () => noop, friendRequestSeen: noop },
      ...{
        getFriendRequests: () => 0,
        getSeenRequests: () => new Set<number>(),
        getFriendChests: () => 0,
      },
    },
    link: createPlayedLink(),
  });

  it("« Ne plus être amis » n'y est que pour un ami dont on connaît l'amitié (ADR 0216)", () => {
    const html = renderToStaticMarkup(
      createElement(
        Friends.Provider,
        { value: desk(() => true) },
        createElement(PlayerSheet, met()),
      ),
    );
    expect(html).toContain("Ne plus être amis");
    expect(sheet(at(9, card))).not.toContain("Ne plus être amis");
  });

  const fights = 'data-testid="friend-fights"';
  const framed = (live: { readonly tree: () => unknown }): string =>
    renderToStaticMarkup(live.tree() as ReactElement);

  it("la fiche d'un ami dit que ses combats ne donnent rien (ADR 0256)", () => {
    expect(framed(mountLive(PlayerSheet, met()))).toContain(fights);
    expect(framed(mountLive(PlayerSheet, stranger))).not.toContain(fights);
    expect(framed(mountLive(PlayerSheet, met({ state: at(7, card) })))).not.toContain(fights);
  });

  it("accepter depuis la fiche montre aussitôt la phrase des combats entre amis", async () => {
    const held = Friends as unknown as { _currentValue: FriendDesk | null };
    held._currentValue = desk(() => true, true);
    const live = mountLive(PlayerSheet, stranger);
    await answersIn();
    expect(framed(live)).not.toContain(fights);
    propsOf(live.tree(), FriendAction)?.link.move("accept");
    await answersIn();
    expect(framed(live)).toContain(fights);
    held._currentValue = null;
  });

  it("finie depuis la fenêtre de l'ami pillé : le carnet partagé l'oublie, et la fiche se ferme", async () => {
    let up = true;
    const held = Friends as unknown as { _currentValue: FriendDesk | null };
    held._currentValue = desk(() => up);
    const book = sharedFriendsBook(held._currentValue);
    await book.open();
    up = false;
    const onClose = vi.fn();
    const live = mountLive(PlayerSheet, met({ onClose }));
    expect(propsOf(live.tree(), FriendAction)).toBeNull();
    const end = propsOf(live.tree(), EndFriendship);
    held._currentValue = null;
    expect(await end?.onEnd()).toBe(true);
    await answersIn();
    expect(book.read()).toMatchObject({ status: "ready", page: { friends: [] } });
    end?.onEnded();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("le nom qu'on vient de cacher ne revient pas en titre quand le joueur quitte la foule", () => {
    const species = "Lycocaris pelagica";
    const all = { lang: "fr" as const, slot: 12, onClose: noop };
    const named = at(9, { ...card, name: "Vilain", species });
    const ranked = mountLive(PlayerSheet, { ...all, state: named });
    const raided = mountLive(PlayerSheet, { ...all, state: at(9), toldName: "Vilain" });
    const seen = (live: { readonly tree: () => unknown }): string =>
      renderToStaticMarkup(live.tree() as ReactElement);
    for (const live of [ranked, raided]) expect(seen(live)).toMatch(/<h2[^>]*>Vilain</);
    hideName({ name: "Vilain", species });
    ranked.set({ ...all, state: at(9) });
    for (const live of [ranked, raided]) {
      expect(seen(live)).toMatch(new RegExp(`<h2[^>]*>${species}<`));
      expect(seen(live)).not.toMatch(/Vilain|undefined/);
    }
    expect(sheet(named)).toMatch(new RegExp(`<h2[^>]*>${species}<`));
    expect(sheet(named)).not.toContain("player-species");
  });

  it("la fiche d'un joueur au nom choisi propose de le signaler", () => {
    const desk = { ask: () => Promise.reject(new Error("rien")), store: { nameReported: noop } };
    const named = { ...card, name: "Vilain", species: "Lycocaris pelagica" };
    const seen = (from: PlayerState): string =>
      renderToStaticMarkup(
        createElement(
          NameReports.Provider,
          { value: desk },
          createElement(PlayerSheet, { state: from, lang: "fr", slot: 12, onClose: noop }),
        ),
      );
    expect(seen(at(9, named))).toContain(">Signaler ce nom</button>");
    expect(seen(at(9, card))).not.toContain("Signaler ce nom");
  });

  it("l'espèce qui passe en titre laisse sa ligne vide : rien ne monte sous le doigt", () => {
    const line = (first: string | null) => {
      const live = mountLive(PlayerSpecies, { species: first });
      live.set({ species: null });
      return renderToStaticMarkup(live.tree() as ReactElement);
    };
    expect(line("Lycocaris pelagica")).toBe(
      '<p class="player-species" data-testid="player-species">\u00A0</p>',
    );
    expect(line(null)).toBe("");
  });

  it("un invité dont on n'a pas la vitrine : « Un rival », sans visage ni carte (ADR 0192)", () => {
    const html = sheet(at(12), 503);
    expect(html).toMatch(/<h2[^>]*>Un rival<\/h2>/);
    expect(shown(html)).toEqual(["sheet", "face"]);
    expect(html).not.toMatch(/role="img"/);
    expect(sheet(at(12), 503, "en")).toMatch(/<h2[^>]*>A rival<\/h2>/);
  });
});
