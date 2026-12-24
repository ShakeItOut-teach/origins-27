import type * as React from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { AccountSheet } from "./AccountSheet";
import { Dialog } from "./Dialog";
import { walk } from "./heldHooks.fixture";
import { OnDemand } from "./OnDemand";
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

function openNotes(tree: unknown): void {
  const entry = (walk(tree) as ReactElement<Named>[]).find(
    (one) => one.props["data-testid"] === "menu-updates",
  );
  entry?.props.onClick?.();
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

  it("arrivée, elle ouvre « Nouveautés » d'un toucher, sans autre attente", () => {
    const sheet = mountLive(AccountSheet, props);
    const html = (): string => renderToStaticMarkup(sheet.tree() as ReactNode);
    expect(html()).toContain(">Ma partie</h2>");
    openNotes(sheet.tree());
    expect(html()).toContain(">Nouveautés</h2>");
    expect(html()).toMatch(/data-testid="updates".*<li>/);
    expect(html()).not.toContain("on-demand-wait");
  });

  it("« Ma partie » est un dialogue du jeu : son titre le nomme, sur le menu comme sur « Nouveautés », et Échap la ferme (F-12, G-17)", () => {
    const sheet = mountLive(AccountSheet, props);
    for (const title of ["Ma partie", "Nouveautés"]) {
      const dialog = sheet.tree() as ReactElement<DialogProps>;
      expect(dialog.type).toBe(Dialog);
      expect(dialog.props.modal).not.toBe(false);
      expect(dialog.props.close?.onClose).toBe(props.onClose);
      const html = renderToStaticMarkup(dialog);
      const id = /aria-labelledby="([^"]+)"/.exec(html)?.[1] ?? "";
      expect(html).toContain(`<h2 id="${id}">${title}</h2>`);
      openNotes(sheet.tree());
    }
  });
});
