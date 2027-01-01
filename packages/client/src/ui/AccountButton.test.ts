import type * as React from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { elementTier } from "@o27/data";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { networkLine } from "../game/network.fixture";
import { AccountButton } from "./AccountButton";
import { AccountFace } from "./AccountFace";
import { GlyphButton } from "./GlyphButton";
import { propsOf, walk } from "./heldHooks.fixture";
import { OnDemand } from "./OnDemand";
import { Portrait } from "./Portrait";
import { ScreenGlyph } from "./ScreenGlyph";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const state = createPlayer(1, 0, 0);
const store = {
  getState: () => state,
  getFriendChests: () => 0,
  getFriendRequests: () => 0,
  subscribe: () => () => undefined,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("l'icône « Ma partie » (ADR 0191)", () => {
  it("tant que le portrait n'est pas là, ou s'il ne vient pas, elle garde son dessin", () => {
    const button = mountLive(AccountButton, { store, lang: "fr", onOpen: () => undefined });
    const drawn = renderToStaticMarkup(button.tree() as ReactNode);
    expect(drawn).toContain('aria-label="Ma partie"');
    expect(drawn).toContain('class="glyph-button account-open"');
    const part = walk(button.tree()).find((node) => node.type === OnDemand) as
      ReactElement<ComponentProps<typeof OnDemand>> | undefined;
    const missing = part?.props.still?.({ kind: "missing", tries: 1, retry: () => undefined });
    const crashed = part?.props.still?.({ kind: "crashed" });
    const waiting = part?.props.still?.({ kind: "waiting" });
    for (const view of [missing, crashed, waiting])
      expect(propsOf(view, ScreenGlyph)?.id).toBe("account");
  });

  it("arrivé, le portrait montre la figure, l'eau et le contour portés", () => {
    const worn = {
      ...state,
      portrait: { figure: "heros-ammonite", water: "cobalt", outline: "cilia" } as const,
    };
    const face = mountLive(AccountFace, {
      store: { ...store, getState: () => worn },
      lang: "fr",
    });
    expect(propsOf(face.tree(), Portrait)).toMatchObject({ ...worn.portrait, size: "icon" });
  });

  it("la tête de l'icône est redemandée quand le réseau revient", () => {
    const line = networkLine();
    const worn = {
      ...state,
      portrait: { figure: "heros-ammonite", water: "night", outline: "membrane" } as const,
    };
    const face = mountLive(AccountFace, {
      store: { ...store, getState: () => worn },
      lang: "fr",
    });
    expect(line.heard()).toBe(0);
    propsOf(face.tree(), Portrait)?.onMissing?.("heros-ammonite");
    expect(propsOf(face.tree(), Portrait)).toBeNull();
    line.back();
    expect(propsOf(face.tree(), Portrait)?.figure).toBe("heros-ammonite");
    propsOf(face.tree(), Portrait)?.onMissing?.("heros-ammonite");
    face.tree();
    expect(line.heard()).toBe(1);
    face.unmount();
    expect(line.heard()).toBe(0);
  });

  it("une tête qui ne vient pas rend son icône au trait, jusqu'à la figure suivante", () => {
    networkLine();
    let worn = {
      ...state,
      portrait: { figure: "heros-ammonite", water: "night", outline: "membrane" },
    } as PlayerState;
    const held = { store: { ...store, getState: () => worn }, lang: "fr" } as const;
    const face = mountLive(AccountFace, held);
    const portrait = propsOf(face.tree(), Portrait);
    portrait?.onMissing?.("heros-ammonite");
    expect(propsOf(face.tree(), ScreenGlyph)?.id).toBe("account");
    worn = { ...worn, portrait: { figure: "cell", water: "cobalt", outline: "membrane" } };
    face.set({ ...held });
    expect(propsOf(face.tree(), Portrait)?.figure).toBe("cell");
  });

  it("c'est l'image de la tête qui prévient quand elle ne vient pas", () => {
    const missing = vi.fn();
    const look = { figure: "tyrannosaur", water: "night", outline: "membrane" } as const;
    const { type: draw } = Portrait as unknown as { type: (props: unknown) => unknown };
    const head = walk(
      mountLive(
        draw as never,
        { ...look, hue: 1, seed: 1, size: "icon", onMissing: missing } as never,
      ).tree(),
    ).find((node) => typeof node.type === "function" && node.type.name === "Head");
    if (head === undefined) throw new Error("tête absente");
    const image = (head.type as (props: unknown) => ReactElement<{ onError: () => void }>)(
      head.props,
    );
    image.props.onError();
    expect(missing).toHaveBeenCalledWith("tyrannosaur");
  });

  it("son point s'allume pour des coffres d'ami, jamais avant le palier de l'onglet (F-03)", () => {
    const shown = (tier: number, chests: number): string =>
      renderToStaticMarkup(
        mountLive(AccountButton, {
          store: { ...store, getState: () => ({ ...state, tier }), getFriendChests: () => chests },
          ...{ lang: "fr" as const, onOpen: () => undefined },
        }).tree() as ReactNode,
      );
    const open = elementTier("friends");
    expect(shown(open, 2)).toContain('data-testid="account-waits"');
    expect(shown(open, 2)).not.toContain('aria-label="Ma partie"');
    for (const quiet of [shown(open, 0), shown(open - 1, 2)]) {
      expect(quiet).not.toContain("account-waits");
      expect(quiet).toContain('aria-label="Ma partie"');
    }
  });

  it("un toucher ouvre « Ma partie »", () => {
    const opened = vi.fn();
    const button = mountLive(AccountButton, { store, lang: "fr", onOpen: opened });
    propsOf(button.tree(), GlyphButton)?.onClick();
    expect(opened).toHaveBeenCalledTimes(1);
  });
});
