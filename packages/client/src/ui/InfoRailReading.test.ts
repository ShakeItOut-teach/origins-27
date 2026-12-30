import type * as React from "react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { walk } from "./heldHooks.fixture";
import { InfoRail } from "./InfoRail";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});
vi.mock("./NameBubble", () => ({ useNameBubble: () => ({ bind: () => ({}), bubble: null }) }));

interface Marked {
  readonly ref?: { current: unknown };
  readonly className?: string;
  readonly onClick?: () => void;
}

const box = (top: number, bottom: number) => ({
  left: 0,
  width: 300,
  top,
  height: bottom - top,
});
const BUBBLE = box(100, 200);
let reading: ReturnType<typeof box> | null = null;
let isSheetOpen = false;

const found = (tree: unknown, name: string): ReactElement<Marked> | undefined =>
  (walk(tree) as ReactElement<Marked>[]).find((one) =>
    (one.props.className ?? "").split(" ").includes(name),
  );

type Body = (leave: () => void) => string;
const railProps = (wake: boolean, body: Body = () => "Touchez un gène.") => ({
  name: "Repères",
  items: [
    {
      id: "tuto",
      label: "Tuto",
      voice: "Tuto",
      icon: null,
      gesture: "railTuto" as const,
      body,
      ...(wake ? { wake: "genes" } : {}),
    },
  ],
  avoid: { ...box(500, 540), inRail: false },
});

const rail = (wake: boolean, body?: Body) =>
  mountLive(InfoRail, railProps(wake, body), (tree) => {
    const pop = found(tree, "info-rail-pop")?.props.ref;
    if (pop !== undefined) pop.current = { getBoundingClientRect: () => BUBBLE };
  });

describe("la bulle d'un tuto et la consigne à lire (ADR 0162)", () => {
  beforeEach(() => {
    vi.stubGlobal("document", {
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      querySelector: (selector: string) => {
        if (selector !== "[data-rail-clear]") return isSheetOpen ? {} : null;
        return reading === null ? null : { getBoundingClientRect: () => reading };
      },
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("une bulle réveillée qui recouvre la consigne se referme ; ouverte d'un toucher, ou à côté, elle reste", () => {
    reading = box(150, 190);
    expect(found(rail(true).tree(), "info-rail-pop")).toBeUndefined();

    reading = box(250, 290);
    expect(found(rail(true).tree(), "info-rail-pop")).toBeDefined();

    reading = box(150, 190);
    const touched = rail(false);
    found(touched.tree(), "info-rail-button")?.props.onClick?.();
    expect(found(touched.tree(), "info-rail-pop")).toBeDefined();
  });

  it("un repère ne se réveille pas sous une fiche ouverte ; il s'ouvre quand elle se ferme", () => {
    reading = null;
    isSheetOpen = true;
    const asleep = rail(true);
    expect(found(asleep.tree(), "info-rail-pop")).toBeUndefined();
    isSheetOpen = false;
    asleep.set(railProps(true));
    expect(found(asleep.tree(), "info-rail-pop")).toBeDefined();
  });

  it("un bouton de la bulle qui mène à une page la referme : la page se lit en entier (ADR 0172)", () => {
    reading = null;
    let leave = (): void => undefined;
    const opened = rail(false, (close) => {
      leave = close;
      return "Événements";
    });
    found(opened.tree(), "info-rail-button")?.props.onClick?.();
    expect(found(opened.tree(), "info-rail-pop")).toBeDefined();
    leave();
    expect(found(opened.tree(), "info-rail-pop")).toBeUndefined();
  });
});
