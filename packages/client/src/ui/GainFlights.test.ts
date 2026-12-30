import { createPlayer } from "@o27/core";
import type * as React from "react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { GainFlights } from "./GainFlights";
import { walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const noop = (): void => undefined;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("les grains de l'énergie qui revient", () => {
  it("sept points d'énergie qui reviennent lancent quatre grains (ADR 0272)", () => {
    const counter = {
      offsetParent: {},
      classList: { add: noop, remove: noop },
      getBoundingClientRect: () => ({ x: 10, y: 20, width: 80, height: 32 }),
    };
    vi.stubGlobal("window", {
      addEventListener: noop,
      removeEventListener: noop,
      setTimeout: () => 1,
      clearTimeout: noop,
      innerWidth: 375,
      innerHeight: 667,
    });
    vi.stubGlobal("document", {
      querySelector: (selector: string) => (selector.includes('"counter-energy"') ? counter : null),
    });
    const born = createPlayer(7, 0, 1000);
    const props = { state: { ...born, energy: 6 }, rateOf: () => 0, chestOpen: false };
    const view = mountLive(GainFlights, props);
    const flying = (): number =>
      (walk(view.tree()) as ReactElement<{ className?: string }>[]).filter(
        (one) => one.props.className === "flight flight-energy",
      ).length;
    expect(flying()).toBe(0);
    view.set({ ...props, state: { ...born, energy: 20 } });
    expect(flying()).toBe(4);
    view.unmount();
  });
});
