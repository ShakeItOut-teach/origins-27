import type * as React from "react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startBackKey } from "../game/backKey";
import { phone } from "../game/backKey.fixture";
import { mountLive } from "../game/liveHooks.fixture";
import { translate } from "../game/text";
import type { PointerFacts } from "../game/useSlideDrag";
import { SlideSea } from "./SlideSea";
import { walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

interface Pressed extends PointerFacts {
  readonly currentTarget: PointerFacts["currentTarget"] & {
    readonly getBoundingClientRect: () => object;
  };
}

interface Part {
  readonly children?: unknown;
  readonly onClick: (event: Pressed) => void;
  readonly onPointerDown: (event: Pressed) => void;
  readonly "data-testid"?: string;
  readonly "data-slide-spot"?: string;
}

const LONG = { left: 20, top: 100, width: 400, height: 200 };
const at = (clientX: number, clientY: number): Pressed => ({
  button: 0,
  pointerId: 1,
  clientX,
  clientY,
  currentTarget: { getBoundingClientRect: () => LONG, setPointerCapture: () => undefined },
});

function sea() {
  const calls: unknown[] = [];
  const none = (): void => undefined;
  const onLeave = vi.fn();
  const mounted = mountLive(SlideSea, {
    lang: "fr",
    holding: { id: "cilia", swallow: () => false, release: none },
    handlers: { onPointerMove: none, onPointerUp: none, onPointerCancel: none },
    onGrip: (across: number, down: number) => calls.push(["grip", across, down]),
    onLeave,
    onTouch: (across: number, down: number) => calls.push(["touch", across, down]),
    onNudge: (key: string) => calls.push(["nudge", key]),
  });
  const buttons = (walk(mounted.tree()) as ReactElement<Part>[]).filter(
    (one) => one.type === "button",
  );
  return { calls, buttons, onLeave };
}

describe("la plaque qui se touche, un organite pris (ADR 0178, 0182)", () => {
  beforeEach(() => {
    vi.stubGlobal("window", new EventTarget());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("le point touché ou repris est une part de la plaque, sur chaque côté, même non carrée", () => {
    const { calls, buttons } = sea();
    const plate = buttons.find((one) => one.props["data-testid"] === "slide-sea");
    plate?.props.onPointerDown(at(120, 150));
    plate?.props.onClick(at(320, 250));
    expect(calls).toEqual([
      ["grip", 0.25, 0.25],
      ["touch", 0.75, 0.75],
    ]);
  });

  it("chaque bouton « Déplacer » pousse de son côté", () => {
    const { calls, buttons } = sea();
    for (const [label, key] of [
      ["slide.goLeft", "ArrowLeft"],
      ["slide.goRight", "ArrowRight"],
      ["slide.goUp", "ArrowUp"],
      ["slide.goDown", "ArrowDown"],
    ] as const) {
      const button = buttons.find((one) => one.props.children === translate("fr", label));
      button?.props.onClick(at(0, 0));
      expect(calls.at(-1), label).toEqual(["nudge", key]);
    }
  });

  it("le retour du téléphone repose l'organite soulevé (ADR 0269)", () => {
    const device = phone([], true, startBackKey);
    device.touch();
    const { onLeave } = sea();
    device.back();
    expect(onLeave).toHaveBeenCalledOnce();
  });

  it("la plaque et les quatre boutons reçoivent le toucher sans reposer l'organite", () => {
    const { buttons } = sea();
    expect(buttons).toHaveLength(5);
    for (const one of buttons) expect(one.props["data-slide-spot"]).toBe("");
  });
});
