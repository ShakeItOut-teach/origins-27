import type * as React from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { AccountTab } from "../game/accountPanels";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { mountLive } from "../game/liveHooks.fixture";
import { AccountSheet } from "./AccountSheet";
import { SettingsTab } from "./AccountTabs";
import { Dialog } from "./Dialog";
import { propsOf, walk } from "./heldHooks.fixture";
import { OnDemand } from "./OnDemand";
import { PageTabs } from "./PageTabs";
import { AccountSheet as AccountOnDemand } from "./LazyAccountSheet";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const nothing = (): void => undefined;
const props: ComponentProps<typeof AccountSheet> = {
  account: null,
  community: null,
  installer: { mode: () => "menu", subscribe: () => nothing, install: nothing },
  lang: "fr",
  tier: 1,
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

  it("deux onglets, Profil et Réglages, ouverte sur Profil ; Amis n'existe pas encore (F-03)", () => {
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
    const pages = (walk(sheet.tree()) as ReactElement<{ className?: string; hidden?: boolean }>[])
      .filter((one) => one.props.className === "account-page")
      .map((one) => one.props.hidden);
    expect(pages).toEqual([false, true]);
  });

  it("dans un écran des Réglages, son titre remplace « Ma partie » et les onglets s'effacent", () => {
    const sheet = mountLive(AccountSheet, { ...props, play });
    press(sheet, "settings");
    settings(sheet)?.props.onPanel("updates");
    expect(html(sheet)).toContain(">Nouveautés</h2>");
    expect(html(sheet)).not.toContain('role="tab"');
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
