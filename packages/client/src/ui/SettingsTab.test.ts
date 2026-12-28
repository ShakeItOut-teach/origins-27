import type * as React from "react";
import { createElement } from "react";
import type { ComponentProps, ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { AccountPanel } from "../game/accountPanels";
import { CHEAT_VIEW, REPORTED, STATS, guardServer } from "../game/guard.fixture";
import { answersIn, mountLive } from "../game/liveHooks.fixture";
import type { PassageDoor } from "../game/passageDoor";
import type { Installer } from "../game/visit";
import { AccountLink } from "./AccountLink";
import { BackLink } from "./BackLink";
import { DeletePanel } from "./DeletePanel";
import { propsOf, walk } from "./heldHooks.fixture";
import { InstallEntry } from "./InstallEntry";
import { PassageEntry } from "./PassageEntry";
import { PassageInstall as InstallNow } from "./PassageInstall";
import { LegalPanel } from "./LegalPanel";
import { NamesPanel as NamesNow } from "./NamesPanel";
import { NotifyEntry, NotifyPanel } from "./NotifyPanel";
import { CheatPanel, FeedbackPanel, NamesPanel, PassageInstall, StatsPanel } from "./OnDemandViews";
import { SettingsMenu } from "./SettingsMenu";
import { SettingsTab } from "./SettingsTab";
import { SoundPanel } from "./SoundPanel";
import { UpdatesPanel } from "./UpdatesPanel";
import { ZoomEntry, ZoomPanel } from "./ZoomPanel";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const nothing = (): void => undefined;
type Props = ComponentProps<typeof SettingsTab>;

const INSTALLER: Installer = {
  ...{ passage: null, mode: () => "menu", subscribe: () => nothing, install: nothing },
};
const DOOR: PassageDoor = {
  side: "browser",
  browser: "safari",
  open: () => Promise.resolve("open"),
};

function pressHow(props: ComponentProps<typeof InstallEntry> | null): void {
  if (props === null) throw new Error("installation absente");
  const entry = mountLive(InstallEntry, props).tree() as ReactElement<never>;
  const how = walk(mountLive(PassageEntry, entry.props).tree()).find(
    (node) => (node.props as { "data-testid"?: string })["data-testid"] === "passage-act",
  ) as ReactElement<{ onClick: () => void }> | undefined;
  how?.props.onClick();
}

function open(change: Partial<Props> = {}) {
  let panel: AccountPanel = "home";
  const base: Props = {
    account: null,
    community: null,
    installer: INSTALLER,
    lang: "fr",
    tier: 12,
    troopRank: 2,
    onSwitchLang: nothing,
    onDeleted: nothing,
    panel,
    onPanel: (next) => {
      panel = next;
      live.set({ ...base, panel });
    },
    ...change,
  };
  const live = mountLive(SettingsTab, base);
  const menu = () => propsOf(live.tree(), SettingsMenu);
  const html = (): string => {
    const shown = menu();
    return shown === null ? "" : renderToStaticMarkup(createElement(SettingsMenu, shown));
  };
  const entries = (): string[] => {
    return [...html().matchAll(/data-testid="menu-([a-z]+)"/g)].map(([, id]) => id ?? "");
  };
  const press = (target: AccountPanel): void => {
    const shown = menu();
    if (shown === null) throw new Error("menu absent");
    const parts = walk(SettingsMenu(shown));
    const button = parts.find(
      (node) => (node.props as { "data-testid"?: string })["data-testid"] === `menu-${target}`,
    ) as ReactElement<{ onClick: () => void }> | undefined;
    if (button !== undefined) button.props.onClick();
    else if (target === "zoom") propsOf(SettingsMenu(shown), ZoomEntry)?.onOpen(target);
    else if (target === "install") pressHow(propsOf(SettingsMenu(shown), InstallEntry));
    else if (target === "notify") propsOf(SettingsMenu(shown), NotifyEntry)?.onOpen(target);
    else throw new Error(`menu-${target} absent`);
  };
  const back = (): void => {
    const link = propsOf(live.tree(), BackLink);
    if (link?.testId === "menu-back") link.onBack();
  };
  const has = (component: unknown): boolean =>
    walk(live.tree()).some((node) => node.type === component);
  return { live, html, entries, press, back, has, panel: () => panel };
}

describe("Réglages : tout l'ancien menu y est", () => {
  it("un joueur ordinaire garde ses entrées, sans statistiques ni triche", async () => {
    const tab = open({ community: guardServer(null, null).community, onWords: nothing });
    await answersIn();
    const shown = tab.entries();
    for (const id of [
      "lang",
      "words",
      "updates",
      "sound",
      "feedback",
      "install",
      "legal",
      "delete",
    ])
      expect(shown, id).toContain(id);
    expect(shown).not.toContain("stats");
    expect(shown).not.toContain("cheat");
    expect(shown).not.toContain("names");
  });

  it("comment installer s'ouvre dans la fiche, avec son retour (G-18)", () => {
    const tab = open({ installer: { ...INSTALLER, passage: DOOR } });
    tab.press("install");
    const shown = propsOf(tab.live.tree(), PassageInstall);
    const html = renderToStaticMarkup(createElement(InstallNow, shown as never));
    expect(html).toContain("passage-install-safari");
    expect(html).not.toContain('role="dialog"');
  });

  it("sans serveur, ni avis ni suppression ; saison close, pas les mots du jeu", () => {
    const shown = open().entries();
    expect(shown).not.toContain("feedback");
    expect(shown).not.toContain("delete");
    expect(shown).not.toContain("words");
    expect(shown).toContain("legal");
  });

  it("un gardien voit les statistiques et la triche, demandées une seule fois", async () => {
    const { community, asked, stats } = guardServer(STATS, CHEAT_VIEW);
    const tab = open({ community });
    await answersIn();
    expect(tab.entries()).toEqual(expect.arrayContaining(["stats", "cheat"]));
    tab.press("cheat");
    expect(tab.has(CheatPanel)).toBe(true);
    tab.back();
    tab.press("stats");
    expect(tab.has(StatsPanel)).toBe(true);
    expect(asked).toEqual([{}]);
    expect(stats).toHaveBeenCalledTimes(1);
  });

  it("l'entrée Triche compte ce qui reste à regarder", async () => {
    const tab = open({ community: guardServer(STATS, CHEAT_VIEW).community });
    await answersIn();
    expect(tab.html()).toMatch(/data-testid="menu-cheat-count"[^>]*>1</);
    expect(tab.html()).toMatch(/data-testid="menu-cheat" aria-label="Triche, 1 à regarder"/);
    expect(tab.html()).toMatch(/data-testid="menu-names-count"[^>]*>1</);
    expect(tab.html()).toMatch(/data-testid="menu-names" aria-label="Noms signalés, 1 à regarder"/);
  });

  it("son propre nom ne compte pas dans ce qui reste à regarder", async () => {
    const [ONE] = REPORTED.names;
    const mine = { ...ONE, id: 8, own: true };
    for (const [waiting, count] of [
      [[mine], null],
      [[mine, ONE], "1"],
    ] as const) {
      const { community, told } = guardServer(STATS, CHEAT_VIEW);
      told.unshift({ names: waiting });
      const tab = open({ community });
      await answersIn();
      expect(tab.entries()).toContain("names");
      const found = /data-testid="menu-names-count"[^>]*>(\d+)</.exec(tab.html())?.[1] ?? null;
      expect(found).toBe(count);
    }
  });

  it("noms signalés en panne : l'entrée reste, l'écran le dit, et « Réessayer » montre la liste", async () => {
    const { community, names, told } = guardServer(STATS, CHEAT_VIEW);
    told.unshift(500);
    const tab = open({ community });
    await answersIn();
    expect(tab.entries()).toContain("names");
    expect(tab.html()).not.toContain("menu-names-count");
    tab.press("names");
    const props = () => {
      const held = propsOf(tab.live.tree(), NamesPanel);
      if (held === null) throw new Error("écran absent");
      return held;
    };
    const shown = (): string => renderToStaticMarkup(createElement(NamesNow, props()));
    expect(shown()).toContain("Pas de réponse du serveur. Réessayez.");
    expect(shown()).toContain(">Réessayer</button>");
    expect(shown()).not.toContain("Aucun nom");
    expect(await props().onRetry()).toBe(true);
    expect(names).toEqual([{}, {}]);
    expect(shown()).toContain(">Vilain</h3>");
  });

  it("chaque entrée ouvre son écran, et « Retour » ramène au menu", async () => {
    vi.stubGlobal("window", { localStorage: { getItem: () => null, setItem: nothing } });
    const community = guardServer(STATS, CHEAT_VIEW).community;
    const tab = open({ community, installer: { ...INSTALLER, passage: DOOR } });
    await answersIn();
    const screens: Readonly<Record<Exclude<AccountPanel, "home">, () => boolean>> = {
      updates: () => tab.has(UpdatesPanel),
      sound: () => tab.has(SoundPanel),
      zoom: () => tab.has(ZoomPanel),
      notify: () => propsOf(tab.live.tree(), NotifyPanel)?.shown === true,
      install: () => tab.has(PassageInstall),
      feedback: () => tab.has(FeedbackPanel),
      legal: () => tab.has(LegalPanel),
      stats: () => tab.has(StatsPanel),
      cheat: () => tab.has(CheatPanel),
      names: () => tab.has(NamesPanel),
      delete: () => propsOf(tab.live.tree(), DeletePanel)?.shown === true,
    };
    for (const [id, isShown] of Object.entries(screens)) {
      expect(isShown(), id).toBe(false);
      tab.press(id as AccountPanel);
      expect(tab.panel()).toBe(id);
      expect(isShown(), id).toBe(true);
      expect(tab.has(SettingsMenu), id).toBe(false);
      tab.back();
      expect(tab.panel()).toBe("home");
      expect(isShown(), id).toBe(false);
      expect(tab.has(SettingsMenu)).toBe(true);
    }
    vi.unstubAllGlobals();
  });

  it("le lien par e-mail et la suppression restent montés hors de leur écran", () => {
    const tab = open({ community: guardServer(null, null).community });
    const shown = () => [
      propsOf(tab.live.tree(), AccountLink)?.shown,
      propsOf(tab.live.tree(), DeletePanel)?.shown,
    ];
    expect(shown()).toEqual([true, false]);
    tab.press("delete");
    expect(shown()).toEqual([false, true]);
  });
});
