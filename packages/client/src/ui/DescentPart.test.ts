import { DAY_MS, createPlayer, descentOffer } from "@o27/core";
import type * as React from "react";
import type { ComponentProps, ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { readTokens } from "../game/tokenSheet.fixture";
import { DescentPart } from "./DescentPart";
import { walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});
vi.mock("../game/tokens", async (original) => ({
  ...(await original<object>()),
  tokenMs: (name: string) => readTokens().seconds(name) * 1000,
}));

interface Marked {
  readonly ref?: { current: unknown };
  readonly onClick?: () => void;
  readonly "data-testid"?: string;
}

const WAIT = readTokens().seconds("--dur-appear") * 1000;
const NOW = 1_800_000_000_000 + 26 * DAY_MS;
const born = createPlayer(7, NOW - 26 * DAY_MS, NOW, { worldSeed: 27, slot: 4 });
const state = { ...born, tier: 9, zone: 2 };
const body = { name: "body" };
let active: unknown = body;

const buttons = (tree: unknown): readonly Marked[] =>
  (walk(tree) as ReactElement<Marked>[]).map(({ props }) => props);

function attach(tree: unknown): void {
  for (const { ref, "data-testid": id } of buttons(tree)) {
    if (ref === undefined) continue;
    ref.current = {
      focus: () => {
        active = id;
      },
    };
  }
}

function open() {
  const offer = descentOffer(state);
  if (offer === null) throw new Error("descente attendue");
  const did: string[] = [];
  const props: ComponentProps<typeof DescentPart> = {
    ...{ state, lang: "fr", offer, refusal: null },
    ...{ isLost: false, isLeaving: false, isMoved: false },
    onAsk: (isAsked) => {
      did.push(isAsked ? "demander" : "rester");
      live.set({ ...props, isLeaving: isAsked });
    },
    onGo: () => {
      did.push("redescendre");
    },
  };
  const live = mountLive(DescentPart, props, attach);
  live.tree();
  const press = (id: string): void => {
    const button = buttons(live.tree()).find((one) => one["data-testid"] === id);
    if (button?.onClick === undefined) throw new Error(`bouton absent : ${id}`);
    if (active === id) active = body;
    button.onClick();
    live.tree();
  };
  return { did, press };
}

beforeEach(() => {
  vi.useFakeTimers();
  active = body;
  vi.stubGlobal("document", {
    get activeElement() {
      return active;
    },
    body,
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("redescendre, par les vrais boutons (F-13)", () => {
  it("un double toucher sur « Redescendre » ne confirme pas : la confirmation attend d'être posée", () => {
    const { did, press } = open();
    vi.advanceTimersByTime(10 * WAIT);
    press("descend");
    press("descend-confirm");
    vi.advanceTimersByTime(WAIT - 1);
    press("descend-confirm");
    expect(did).toEqual(["demander"]);
    vi.advanceTimersByTime(1);
    press("descend-confirm");
    expect(did).toEqual(["demander", "redescendre"]);
  });

  it("chaque bouton fait ce qu'il dit : demander, rester, redescendre", () => {
    const { did, press } = open();
    press("descend");
    expect(did).toEqual(["demander"]);
    press("descend-stay");
    expect(did).toEqual(["demander", "rester"]);
    press("descend");
    vi.advanceTimersByTime(WAIT);
    press("descend-confirm");
    expect(did).toEqual(["demander", "rester", "demander", "redescendre"]);
  });

  it("au clavier, le focus va à « Rester ici », puis revient sur « Redescendre » (F-11)", () => {
    const { press } = open();
    active = "descend";
    press("descend");
    expect(active).toBe("descend-stay");
    press("descend-stay");
    expect(active).toBe("descend");
  });
});
