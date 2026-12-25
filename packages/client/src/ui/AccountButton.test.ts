import type * as React from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createPlayer } from "@o27/core";
import { describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { AccountButton } from "./AccountButton";
import { AccountFace } from "./AccountFace";
import { walk } from "./heldHooks.fixture";
import { OnDemand } from "./OnDemand";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const state = createPlayer(1, 0, 0);
const store = { getState: () => state, subscribe: () => () => undefined };

describe("l'icône « Ma partie » (ADR 0191)", () => {
  it("tant que le portrait n'est pas là, ou s'il ne vient pas, elle garde son dessin", () => {
    const button = mountLive(AccountButton, { store, lang: "fr", onOpen: () => undefined });
    const html = renderToStaticMarkup(button.tree() as ReactNode);
    expect(html).toContain("screen-glyph is-account");
    expect(html).toContain('aria-label="Ma partie"');
    const part = walk(button.tree()).find((node) => node.type === OnDemand) as
      ReactElement<ComponentProps<typeof OnDemand>> | undefined;
    const missing = part?.props.still?.({ kind: "missing", tries: 1, retry: () => undefined });
    const crashed = part?.props.still?.({ kind: "crashed" });
    for (const view of [missing, crashed])
      expect(renderToStaticMarkup(view)).toContain("is-account");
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
    const html = renderToStaticMarkup(face.tree() as ReactNode);
    expect(html).toContain("/portrait/petit/heros-ammonite.webp");
    expect(html).toContain("portrait-cilia");
  });

  it("un toucher ouvre « Ma partie »", () => {
    const opened = vi.fn();
    const button = mountLive(AccountButton, { store, lang: "fr", onOpen: opened });
    const found = walk(button.tree()).find((node) => node.type === "button") as
      ReactElement<{ onClick: () => void }> | undefined;
    found?.props.onClick();
    expect(opened).toHaveBeenCalledTimes(1);
  });
});
