import { createElement } from "react";
import type * as React from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { AccountSheet } from "./AccountSheet";
import { walk } from "./heldHooks.fixture";
import type { OnDemand } from "./OnDemand";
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

  it("pendant l'attente, l'écran sait qu'une fiche arrive, et rien ne bouge", () => {
    expect(renderToStaticMarkup(createElement(AccountOnDemand, props))).toBe(
      '<span hidden="" data-sheet-wait=""></span>',
    );
  });

  it("arrivée, elle ouvre « Nouveautés » d'un toucher, sans autre attente", () => {
    const sheet = mountLive(AccountSheet, props);
    const html = (): string => renderToStaticMarkup(sheet.tree() as ReactNode);
    expect(html()).toContain("<h2>Ma partie</h2>");
    const entry = (walk(sheet.tree()) as ReactElement<Named>[]).find(
      (one) => one.props["data-testid"] === "menu-updates",
    );
    entry?.props.onClick?.();
    expect(html()).toContain("<h2>Nouveautés</h2>");
    expect(html()).toMatch(/data-testid="updates".*<li>/);
    expect(html()).not.toContain("on-demand-wait");
  });
});
