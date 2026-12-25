import type * as React from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PANEL_TITLE } from "../game/accountPanels";
import type { AccountPanel } from "../game/accountPanels";
import type { Community } from "../game/community";
import { mountLive } from "../game/liveHooks.fixture";
import { AccountLink } from "./AccountLink";
import { DeletePanel } from "./DeletePanel";
import { walk } from "./heldHooks.fixture";
import { NotifyEntry, NotifyPanel } from "./NotifyPanel";
import { CheatPanel, FeedbackPanel, StatsPanel } from "./OnDemandViews";
import { SettingsMenu } from "./SettingsMenu";
import { SettingsTab } from "./SettingsTab";
import { ZoomEntry } from "./ZoomPanel";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const nothing = (): void => undefined;
const STATS = { players: 3 };
const VIEW = {
  signalements: [{ id: 7, sorte: "meme_ip", creeLe: 0, comptes: [] }],
  marquesDuJour: 1,
};

function community(guard: boolean) {
  const asked: unknown[] = [];
  const service = {
    stats: () => Promise.resolve(guard ? STATS : null),
    cheat: (request: unknown) => {
      asked.push(request);
      return Promise.resolve(guard ? VIEW : "refused");
    },
  };
  return { service: service as unknown as Community, asked };
}

type Props = ComponentProps<typeof SettingsTab>;

function open(change: Partial<Props> = {}) {
  let panel: AccountPanel = "home";
  const base: Props = {
    account: null,
    community: null,
    installer: { mode: () => "menu", subscribe: () => nothing, install: nothing },
    lang: "fr",
    tier: 12,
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
  const menu = (): ReactElement<ComponentProps<typeof SettingsMenu>> | undefined =>
    walk(live.tree()).find((node) => node.type === SettingsMenu) as never;
  const html = (): string => renderToStaticMarkup(menu() as ReactNode);
  const entries = (): string[] => {
    return [...html().matchAll(/data-testid="menu-([a-z]+)"/g)].map(([, id]) => id ?? "");
  };
  const press = (target: AccountPanel): void => {
    const shown = menu();
    if (shown === undefined) throw new Error("menu absent");
    const parts = walk(SettingsMenu(shown.props));
    const button = parts.find(
      (node) => (node.props as { "data-testid"?: string })["data-testid"] === `menu-${target}`,
    ) as ReactElement<{ onClick: () => void }> | undefined;
    if (button !== undefined) button.props.onClick();
    else if (target === "zoom" || target === "notify") {
      const entry = target === "zoom" ? ZoomEntry : NotifyEntry;
      const found = parts.find((node) => node.type === entry) as
        ReactElement<{ onOpen: (panel: AccountPanel) => void }> | undefined;
      found?.props.onOpen(target);
    } else throw new Error(`menu-${target} absent`);
  };
  const back = (): void => {
    const button = walk(live.tree()).find(
      (node) => (node.props as { "data-testid"?: string })["data-testid"] === "menu-back",
    ) as ReactElement<{ onClick: () => void }> | undefined;
    button?.props.onClick();
  };
  const has = (component: unknown): boolean =>
    walk(live.tree())
      .flatMap((node) =>
        typeof node.type === "function" && node.type.name === "GuardPanel"
          ? walk((node.type as (props: unknown) => unknown)(node.props))
          : [node],
      )
      .some((node) => node.type === component);
  const props = (component: unknown) =>
    walk(live.tree()).find((node) => node.type === component)?.props as { shown?: boolean };
  return { live, html, entries, press, back, has, props, panel: () => panel };
}

const settle = () => new Promise((done) => setTimeout(done, 0));

describe("Réglages : tout l'ancien menu y est", () => {
  it("un joueur ordinaire garde ses entrées, sans statistiques ni triche", async () => {
    const tab = open({ community: community(false).service, onWords: nothing });
    await settle();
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
  });

  it("sans serveur, ni avis ni suppression ; saison close, pas les mots du jeu", () => {
    const shown = open().entries();
    expect(shown).not.toContain("feedback");
    expect(shown).not.toContain("delete");
    expect(shown).not.toContain("words");
    expect(shown).toContain("legal");
  });

  it("un gardien voit les statistiques et la triche, demandées une seule fois", async () => {
    const { service, asked } = community(true);
    const tab = open({ community: service });
    await settle();
    expect(tab.entries()).toEqual(expect.arrayContaining(["stats", "cheat"]));
    tab.press("cheat");
    expect(tab.has(CheatPanel)).toBe(true);
    tab.back();
    tab.press("stats");
    expect(tab.has(StatsPanel)).toBe(true);
    expect(asked).toEqual([{}]);
  });

  it("l'entrée Triche compte ce qui reste à regarder", async () => {
    const tab = open({ community: community(true).service });
    await settle();
    expect(tab.html()).toMatch(/data-testid="menu-cheat-count"[^>]*>1</);
    expect(tab.html()).toMatch(/data-testid="menu-cheat" aria-label="Triche, 1 à regarder"/);
  });

  it("chaque entrée ouvre son écran, et « Retour » ramène au menu", async () => {
    vi.stubGlobal("window", { localStorage: { getItem: () => null, setItem: nothing } });
    const tab = open({ community: community(true).service });
    await settle();
    const panels = (Object.keys(PANEL_TITLE) as AccountPanel[]).filter((id) => id !== "home");
    for (const id of panels) {
      tab.press(id);
      expect(tab.panel()).toBe(id);
      expect(tab.has(SettingsMenu), id).toBe(false);
      tab.back();
      expect(tab.panel()).toBe("home");
      expect(tab.has(SettingsMenu)).toBe(true);
    }
    vi.unstubAllGlobals();
    tab.press("feedback");
    expect(tab.has(FeedbackPanel)).toBe(true);
  });

  it("le lien par e-mail, les notifications et la suppression restent montés hors de leur écran", () => {
    const tab = open({ community: community(false).service });
    expect(tab.props(AccountLink).shown).toBe(true);
    expect(tab.props(DeletePanel).shown).toBe(false);
    tab.press("delete");
    expect(tab.props(AccountLink).shown).toBe(false);
    expect(tab.props(NotifyPanel).shown).toBe(false);
    expect(tab.props(DeletePanel).shown).toBe(true);
  });
});
