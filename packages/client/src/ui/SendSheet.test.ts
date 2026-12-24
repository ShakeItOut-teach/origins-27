import type * as React from "react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { walk } from "./heldHooks.fixture";
import { SendSheet } from "./SendSheet";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  const { liveHooks } = await import("../game/liveHooks.fixture");
  return { ...real, ...liveHooks(real), useContext: () => null };
});

type Props = Parameters<typeof SendSheet>[0];
type Any = ReactElement<Record<string, unknown>>;

const PAGE = 667;
const LIFTED = 407;

describe("le champ touché, clavier ouvert (T1-E28)", () => {
  const field = { scrollIntoView: vi.fn() };
  const view = {
    height: PAGE,
    offsetTop: 0,
    scale: 1,
    heard: new Set<() => void>(),
    addEventListener: (_: string, run: () => void) => void view.heard.add(run),
    removeEventListener: (_: string, run: () => void) => void view.heard.delete(run),
  };
  const resize = (height: number): void => {
    view.height = height;
    for (const run of view.heard) run();
  };

  beforeEach(() => {
    field.scrollIntoView.mockClear();
    view.height = PAGE;
    view.heard.clear();
    vi.stubGlobal("window", { innerHeight: PAGE, visualViewport: view });
    vi.stubGlobal("document", { activeElement: field });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const props: Props = {
    lang: "fr",
    testId: "rival-sheet",
    gesture: "legendForecast",
    title: null,
    facts: null,
    entries: () => [],
    quick: null,
    dock: null,
    children: null,
    above: "false-0",
    onClose: () => undefined,
  };
  const attach = (tree: unknown): void => {
    const list = (walk(tree) as Any[]).find((one) => one.props["data-testid"] === "send-scroll");
    const ref = list?.props.ref as { current: unknown } | undefined;
    if (ref === undefined) throw new Error("liste attendue");
    ref.current = { contains: (one: unknown) => one === field, scrollTo: () => undefined };
  };

  it("revient à la vue quand une ligne arrive au-dessus de lui, et seulement alors", () => {
    const page = mountLive(SendSheet, props, attach);
    resize(LIFTED);
    page.tree();
    expect(field.scrollIntoView).toHaveBeenCalledTimes(1);
    page.set({ ...props, title: "autre" });
    expect(field.scrollIntoView).toHaveBeenCalledTimes(1);
    page.set({ ...props, above: "true-0" });
    expect(field.scrollIntoView).toHaveBeenCalledTimes(2);
    page.set({ ...props, above: "false-5" });
    expect(field.scrollIntoView).toHaveBeenCalledTimes(3);
  });

  it("sans clavier, la liste reste à ce qui vient d'arriver", () => {
    const page = mountLive(SendSheet, props, attach);
    page.set({ ...props, above: "true-0" });
    expect(field.scrollIntoView).not.toHaveBeenCalled();
  });
});
