import {
  DAY_MS,
  MICRO,
  advance,
  allianceToday,
  allianceView,
  applyOrder,
  createPlayer,
  donationsPerDay,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { isValidElement } from "react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { onLootHome } from "../game/lootFlight";
import type { LootLaunch } from "../game/lootFlight";
import { readTokens } from "../game/tokenSheet.fixture";
import { AllianceTechs } from "./AllianceTechs";

vi.mock("react", async (original) => {
  const real = await original<Record<string, unknown>>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks(real) };
});
vi.mock("../game/tokens", () => ({
  tokenMs: (name: string) => readTokens().seconds(name) * 1000,
}));

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 10 * DAY_MS + 3_600_000;

interface Part {
  readonly children?: ReactNode;
  readonly "data-testid"?: string;
  readonly value?: number;
  readonly onClick?: (event: unknown) => void;
}

function parts(node: unknown, found: Part[] = []): Part[] {
  if (Array.isArray(node)) node.forEach((child) => parts(child, found));
  else if (isValidElement<Part>(node)) {
    found.push(node.props);
    const drawn =
      typeof node.type === "function"
        ? (node.type as (props: Part) => ReactNode)(node.props)
        : node.props.children;
    parts(drawn, found);
  }
  return found;
}

function member(): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return advance(
    {
      ...base,
      tier: 9,
      resources: { sugar: 1e5 * MICRO, bricks: 1e5 * MICRO, proteins: 0 },
      shieldUntil: 0,
      nextRaidAt: NOW + 30 * DAY_MS,
    },
    NOW,
  ).state;
}

const ADVISED = allianceView(member())?.recommended ?? "network";
const MOST = donationsPerDay(member());

function opened(accepts = true) {
  let state = member();
  const sent: Order[] = [];
  const onOrder = (order: Order): boolean => {
    const step = applyOrder(state, order, state.now);
    if (!accepts || !step.ok) return false;
    sent.push(order);
    state = step.state;
    return true;
  };
  const live = mountLive(
    (now: PlayerState) => parts(AllianceTechs({ state: now, lang: "fr", onOrder })),
    state,
  );
  const part = (id: string): Part => {
    live.set(state);
    const found = (live.tree() as Part[]).find((one) => one["data-testid"] === id);
    if (found === undefined) throw new Error(`absent : ${id}`);
    return found;
  };
  const press = (id: string, timeStamp = 0): void => {
    const currentTarget = {
      getBoundingClientRect: () => ({ left: 20, top: 700, width: 300, height: 48 }),
    };
    part(id).onClick?.({ timeStamp, currentTarget });
  };
  return { sent, part, press, today: () => allianceToday(state).donations, close: live.unmount };
}

const slide = (part: Part, value: number): void => {
  (part as { onChange?: (event: unknown) => void }).onChange?.({ target: { value } });
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("la page des dons, au toucher (ADR 0203)", () => {
  it("un double toucher sur un lot de dons n'envoie qu'un ordre", () => {
    const page = opened();
    slide(page.part("donation-range"), 5);
    expect(page.part("donation-range").value).toBe(5);
    page.press(`donate-${ADVISED}`, 1000);
    page.press(`donate-${ADVISED}`, 1150);
    expect(page.sent).toEqual([{ type: "donate", tech: ADVISED, count: 5 }]);
    expect(page.today()).toBe(5);
    page.press(`donate-${ADVISED}`, 1500);
    expect(page.today()).toBe(6);
    page.close();
  });

  it("un don accepté envoie un envol de crédits depuis le bouton, un don refusé n'envoie rien", () => {
    const flown: LootLaunch[] = [];
    const stop = onLootHome((launches) => flown.push(...launches));
    const refused = opened(false);
    refused.press(`donate-${ADVISED}`);
    expect(flown).toEqual([]);
    refused.close();
    const page = opened();
    page.press(`donate-${ADVISED}`);
    stop();
    expect(flown).toEqual([{ kind: "credits", x: 170, y: 724, grains: 3 }]);
    expect(page.part("counter-credits").children).toBeDefined();
    page.close();
  });

  it("un don seul touché deux fois en fait deux", () => {
    const page = opened();
    page.press(`donate-${ADVISED}`, 1000);
    page.press(`donate-${ADVISED}`, 1150);
    expect(page.sent).toHaveLength(2);
    expect(page.today()).toBe(2);
    page.close();
  });

  it("après « Max » sur une recherche, une autre s'ouvre sur un seul don", () => {
    const page = opened();
    page.press("donation-max");
    expect(page.part("donation-range").value).toBe(MOST);
    page.press(`tech-${ADVISED}`);
    expect(page.part("donation-range").value).toBe(MOST);
    page.press("tech-membrane");
    expect(page.part("donation-range").value).toBe(1);
    expect(page.part("donate-membrane").children).toBe("Donner");
    page.close();
  });
});
