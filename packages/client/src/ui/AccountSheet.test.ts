import { applyOrder, createPlayer } from "@o27/core";
import { elementTier } from "@o27/data";
import type { Order } from "@o27/data";
import type * as React from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { AccountTab } from "../game/accountPanels";
import { startBackKey } from "../game/backKey";
import { phone } from "../game/backKey.fixture";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { mountLive } from "../game/liveHooks.fixture";
import { OnScreen } from "../game/useBackKey";
import { AccountSheet } from "./AccountSheet";
import { FriendOpening, FriendsTab, ProfileTab, SettingsTab } from "./AccountTabs";
import { Dialog } from "./Dialog";
import { propsOf, walk } from "./heldHooks.fixture";
import { OnDemand } from "./OnDemand";
import { PageTabs } from "./PageTabs";
import { AccountSheet as AccountOnDemand } from "./LazyAccountSheet";

vi.mock("../game/refocus", () => ({ refocus: vi.fn() }));
vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const nothing = (): void => undefined;
const props: ComponentProps<typeof AccountSheet> = {
  account: null,
  community: null,
  installer: { passage: null, mode: () => "menu", subscribe: () => nothing, install: nothing },
  lang: "fr",
  tier: 1,
  troopRank: 1,
  play: null,
  onClose: nothing,
  onSwitchLang: nothing,
  onDeleted: nothing,
};

type DialogProps = ComponentProps<typeof Dialog>;

interface Named {
  readonly "data-testid"?: string;
  readonly onClick?: () => void;
}

describe("« Ma partie », chargée à son ouverture (F-15)", () => {
  it("le morceau ne vient pas : sa panne se ferme comme la fiche (F-05, F-12)", () => {
    const node = AccountOnDemand(props) as ReactElement<Parameters<typeof OnDemand>[0]>;
    expect(node.props.sheet).toBe(true);
    expect(node.props.onDismiss).toBe(props.onClose);
    expect(node.props.props).toBe(props);
  });

  it("pendant l'attente, « Ma partie » se voit et se ferme (F-05, G-18)", () => {
    const closed = vi.fn();
    const asked = AccountOnDemand({ ...props, onClose: closed }) as ReactElement<
      Parameters<typeof OnDemand>[0]
    >;
    vi.stubGlobal("window", new EventTarget());
    const waiting = mountLive(OnDemand, asked.props).tree() as ReactElement<DialogProps>;
    vi.unstubAllGlobals();
    expect(waiting.type).toBe(Dialog);
    expect(waiting.props.modal).not.toBe(false);
    waiting.props.close?.onClose();
    expect(closed).toHaveBeenCalledTimes(1);
    const html = renderToStaticMarkup(waiting);
    expect(html).toMatch(/^<div class="veil /);
    const title = /aria-labelledby="([^"]+)"/.exec(html)?.[1] ?? "";
    expect(html).toContain(`<h2 id="${title}"`);
    expect(html).toContain("Planche en préparation…</h2>");
    expect(html).toContain('data-testid="glyph-close"');
  });
});

describe("« Ma partie » en onglets (ADR 0191)", () => {
  const play = { store: {}, onGo: nothing } as unknown as NonNullable<typeof props.play>;
  const html = (sheet: { readonly tree: () => unknown }): string =>
    renderToStaticMarkup(sheet.tree() as ReactNode);
  const press = (sheet: { readonly tree: () => unknown }, tab: AccountTab): void => {
    const row = propsOf(sheet.tree(), PageTabs<AccountTab>);
    if (row === null) throw new Error("onglets absents");
    const button = (walk(PageTabs(row)) as ReactElement<Named>[]).find(
      (one) => one.props["data-testid"] === `account-tab-${tab}`,
    );
    button?.props.onClick?.();
  };
  const settings = (sheet: { readonly tree: () => unknown }) =>
    walk(sheet.tree()).find((one) => one.type === SettingsTab) as
      ReactElement<ComponentProps<typeof SettingsTab>> | undefined;

  it("deux onglets, Profil et Réglages, ouverte sur Profil ; Amis attend son palier (F-03)", () => {
    const sheet = mountLive(AccountSheet, { ...props, play });
    const tabs = [
      ...html(sheet).matchAll(/role="tab" aria-selected="(\w+)"[^>]*aria-label="([^"]+)"/g),
    ];
    expect(tabs.map(([, on, name]) => [name, on])).toEqual([
      ["Profil", "true"],
      ["Réglages", "false"],
    ]);
    expect(settings(sheet)).toBeUndefined();
    expect(html(sheet)).not.toContain("data-page-tab");
  });

  it("Réglages reste monté quand on revient au Profil : ce qu'on y a tapé survit", () => {
    const sheet = mountLive(AccountSheet, { ...props, play });
    press(sheet, "settings");
    expect(settings(sheet)).toBeDefined();
    press(sheet, "profile");
    expect(settings(sheet)).toBeDefined();
    const pages = (walk(sheet.tree()) as ReactElement<{ hidden?: boolean }>[])
      .filter((one) => one.type === "div" && one.props.hidden !== undefined)
      .map((one) => one.props.hidden);
    expect(pages).toEqual([false, true]);
    expect(propsOf(sheet.tree(), ProfileTab)?.hidden).toBe(false);
    press(sheet, "settings");
    expect(propsOf(sheet.tree(), ProfileTab)?.hidden).toBe(true);
  });

  it("le retour du téléphone ramène à l'onglet d'avant, la fiche reste (ADR 0269)", () => {
    const device = phone([], true, startBackKey);
    device.touch();
    const onClose = vi.fn();
    const sheet = mountLive(AccountSheet, { ...props, play, onClose });
    press(sheet, "settings");
    sheet.tree();
    device.back();
    expect(propsOf(sheet.tree(), ProfileTab)?.hidden).toBe(false);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("Réglages caché ne prend plus de retour", () => {
    const sheet = mountLive(AccountSheet, { ...props, play });
    const isOnScreen = () =>
      propsOf(sheet.tree(), OnScreen as unknown as (its: { value: boolean }) => unknown)?.value;
    press(sheet, "settings");
    expect(isOnScreen()).toBe(true);
    press(sheet, "profile");
    expect(isOnScreen()).toBe(false);
  });

  it("dans un écran des Réglages, son titre remplace « Ma partie » et les onglets s'effacent", () => {
    const sheet = mountLive(AccountSheet, { ...props, play });
    press(sheet, "settings");
    settings(sheet)?.props.onPanel("updates");
    expect(html(sheet)).toContain(">Nouveautés</h2>");
    expect(html(sheet)).not.toContain('role="tab"');
  });

  it("le panneau porte le nom de l'onglet ouvert, et n'en est plus un sans onglets (F-11)", () => {
    const sheet = mountLive(AccountSheet, { ...props, play });
    expect(html(sheet)).toMatch(/role="tabpanel" aria-label="Profil"/);
    press(sheet, "settings");
    expect(html(sheet)).toMatch(/role="tabpanel" aria-label="Réglages"/);
    settings(sheet)?.props.onPanel("updates");
    expect(html(sheet)).not.toContain("tabpanel");
    expect(html(mountLive(AccountSheet, props))).not.toContain("tabpanel");
  });

  it("changer d'onglet ou d'écran remonte en haut de la fiche", () => {
    const body = { scrollTop: 240 };
    const sheet = mountLive(AccountSheet, { ...props, play }, (tree) => {
      for (const { props: held } of walk(tree) as ReactElement<{ ref?: { current: unknown } }>[])
        if (held.ref !== undefined) held.ref.current = body;
    });
    expect(body.scrollTop).toBe(0);
    for (const change of [
      () => {
        press(sheet, "settings");
      },
      () => settings(sheet)?.props.onPanel("updates"),
      () => settings(sheet)?.props.onPanel("home"),
    ]) {
      body.scrollTop = 240;
      change();
      sheet.tree();
      expect(body.scrollTop).toBe(0);
    }
  });

  it("suivre un lien du Profil ferme « Ma partie », puis mène à la page", () => {
    const steps: unknown[] = [];
    const sheet = mountLive(AccountSheet, {
      ...props,
      onClose: () => steps.push("fermée"),
      play: { ...play, onGo: (...to) => steps.push(to) },
    });
    propsOf(sheet.tree(), ProfileTab)?.onGo("cell", "chests");
    expect(steps).toEqual(["fermée", ["cell", "chests"]]);
  });

  it("chaque onglet ouvert se compte (C-17)", () => {
    const kept = new Map<string, string>();
    const shelf = {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => {
        kept.set(key, value);
      },
    };
    countGesturesOn(shelf);
    press(mountLive(AccountSheet, { ...props, play }), "settings");
    expect(pendingGestures(shelf)).toEqual({ profileOpen: 1, settingsOpen: 1 });
  });

  it("saison close, sans partie à montrer : les Réglages seuls, sans onglets", () => {
    const sheet = mountLive(AccountSheet, props);
    expect(html(sheet)).not.toContain('role="tab"');
    expect(settings(sheet)).toBeDefined();
  });

  it("elle reste un dialogue du jeu : son titre la nomme et Échap la ferme (F-12, G-17)", () => {
    const sheet = mountLive(AccountSheet, { ...props, play });
    press(sheet, "settings");
    for (const [panel, title] of [
      ["home", "Ma partie"],
      ["updates", "Nouveautés"],
    ] as const) {
      settings(sheet)?.props.onPanel(panel);
      const dialog = sheet.tree() as ReactElement<DialogProps>;
      expect(dialog.type).toBe(Dialog);
      expect(dialog.props.modal).not.toBe(false);
      expect(dialog.props.close?.onClose).toBe(props.onClose);
      const markup = renderToStaticMarkup(dialog);
      const id = /aria-labelledby="([^"]+)"/.exec(markup)?.[1] ?? "";
      expect(markup).toContain(`<h2 id="${id}">${title}</h2>`);
    }
  });
});

describe("l'onglet Amis de « Ma partie » (ADR 0216)", () => {
  function stage(tier: number, chests: number, held = 0) {
    const born = createPlayer(1, 0, 0);
    const state = {
      ...born,
      tier: 4,
      organelles: { ...born.organelles, symbiosome: 1 },
      heroes: { ...born.heroes, chests: held, arrival: 0 },
    };
    const send = vi.fn((order: Order) => applyOrder(state, order, 0));
    const store = {
      send,
      subscribe: () => nothing,
      getFriendChests: () => chests,
      getState: () => state,
    };
    const community = { friends: vi.fn(() => new Promise<Response>(nothing)) };
    const play = { store, onGo: nothing } as unknown as NonNullable<typeof props.play>;
    const sheet = mountLive(AccountSheet, {
      ...props,
      ...{ tier, play },
      community: community as unknown as NonNullable<typeof props.community>,
    });
    const tabs = () => propsOf(sheet.tree(), PageTabs<AccountTab>);
    return { sheet, tabs, community, send };
  }

  it("au palier d'avant, ni onglet ni point, même avec des coffres (F-03)", () => {
    const { tabs } = stage(elementTier("friends") - 1, 4);
    expect(tabs()?.tabs.map(({ id }) => id)).toEqual(["profile", "settings"]);
  });

  it("le Profil reçoit le serveur, pour y lire et y changer son nom", () => {
    const { sheet, community } = stage(elementTier("friends"), 0);
    expect(propsOf(sheet.tree(), ProfileTab)?.community).toBe(community);
  });

  it("à son palier : l'onglet au milieu, son point seulement s'il y a des coffres", () => {
    const { tabs } = stage(elementTier("friends"), 4);
    expect(tabs()?.tabs.map(({ id }) => id)).toEqual(["profile", "friends", "settings"]);
    expect(tabs()?.tabs[1]?.waiting).toEqual({ count: 4, tone: "reward" });
    expect(tabs()?.tabs[0]?.waiting).toBeUndefined();
    expect(stage(elementTier("friends"), 0).tabs()?.tabs[1]?.waiting?.count).toBe(0);
  });

  it("rien n'est demandé au serveur tant que l'onglet n'est pas ouvert", () => {
    const { sheet, tabs, community } = stage(elementTier("friends"), 0);
    expect(propsOf(sheet.tree(), FriendsTab)).toBeNull();
    expect(community.friends).not.toHaveBeenCalled();
    tabs()?.onPick("friends");
    expect(propsOf(sheet.tree(), FriendsTab)).toMatchObject({ hidden: false, lang: "fr" });
  });

  it("des coffres pris : leur ouverture remplace la fiche, une seule fenêtre à la fois (G-16)", () => {
    const { sheet, tabs } = stage(elementTier("friends"), 2);
    tabs()?.onPick("friends");
    propsOf(sheet.tree(), FriendsTab)?.onScene({ reveals: [], left: 0 });
    const node = sheet.tree() as ReactElement<ComponentProps<typeof FriendOpening>>;
    expect(node.type).toBe(FriendOpening);
    node.props.onClose();
    expect((sheet.tree() as ReactElement).type).not.toBe(FriendOpening);
    expect(tabs()?.current).toBe("friends");
  });

  it("après les coffres d'ami, le retour ramène à l'onglet d'avant", () => {
    const device = phone([], true, startBackKey);
    device.touch();
    const { sheet, tabs } = stage(elementTier("friends"), 2);
    tabs()?.onPick("friends");
    propsOf(sheet.tree(), FriendsTab)?.onScene({ reveals: [], left: 0 });
    const node = sheet.tree() as ReactElement<ComponentProps<typeof FriendOpening>>;
    node.props.onClose();
    const closeSheet = vi.fn();
    device.key.hold({ leave: () => closeSheet, steps: () => 1, isPage: false });
    sheet.tree();
    device.back();
    expect(tabs()?.current).toBe("profile");
    expect(closeSheet).not.toHaveBeenCalled();
  });

  it("onze coffres pris : la fermeture des dix premiers ouvre le dernier", () => {
    const { sheet, tabs, send } = stage(elementTier("friends"), 0, 1);
    tabs()?.onPick("friends");
    propsOf(sheet.tree(), FriendsTab)?.onScene({ reveals: [], left: 1 });
    const node = sheet.tree() as ReactElement<ComponentProps<typeof FriendOpening>>;
    node.props.onClose();
    expect(send.mock.calls).toEqual([[{ type: "openHeroChest", count: 1 }]]);
    expect((sheet.tree() as ReactElement).type).toBe(FriendOpening);
  });
});
