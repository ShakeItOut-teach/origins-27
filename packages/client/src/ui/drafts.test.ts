import { DAY_MS, MICRO, advance, createPlayer, politicsOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BANNER_IDS } from "@o27/data";
import type { BannerId } from "@o27/data";
import type * as React from "react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createCommunity } from "../game/community";
import { startBackKey } from "../game/backKey";
import { phone } from "../game/backKey.fixture";
import { mountLive } from "../game/liveHooks.fixture";
import type { Live } from "../game/liveHooks.fixture";
import { SLIDE_LOOK_DEFAULT } from "../game/slideLook";
import { AllianceTechs } from "./AllianceTechs";
import { ChatPanel } from "./ChatPanel";
import { DefensePanel } from "./DefensePanel";
import { DonationPanel } from "./DonationPanel";
import { GeneGrid } from "./GeneGrid";
import { GenesPanel } from "./GenesPanel";
import { propsOf, walk } from "./heldHooks.fixture";
import { PoliticsPanel } from "./PoliticsPanel";
import { Slide } from "./Slide";
import { SlideLayer } from "./SlideParts";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 10 * DAY_MS + 3_600_000;
const nothing = (): void => undefined;

function player(patch: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  const resources = { sugar: 1e6 * MICRO, bricks: 1e6 * MICRO, proteins: 1e6 * MICRO };
  const ready = { ...base, tier: 9, resources, nextRaidAt: NOW + 30 * DAY_MS, ...patch };
  return advance(ready, NOW).state;
}

interface Part {
  readonly "data-draft"?: string;
  readonly "data-testid"?: string;
  readonly value?: unknown;
  readonly onClick?: () => void;
  readonly onChange?: (event: { readonly target: { readonly value: string } }) => void;
}

const parts = (live: Live<never>): readonly ReactElement<Part>[] =>
  walk(live.tree()) as ReactElement<Part>[];
const drafted = (live: Live<never>): boolean =>
  parts(live).some((one) => one.props["data-draft"] !== undefined);
const part = (live: Live<never>, id: string): Part | undefined =>
  parts(live).find((one) => one.props["data-testid"] === id)?.props;

describe("un choix pas encore envoyé se signale : le voyage au coffre l'attend (ADR 0239)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("un message commencé dans la discussion", () => {
    vi.useFakeTimers();
    const community = createCommunity(
      () => Promise.reject(new Error("hors ligne")),
      () => undefined,
    );
    const live = mountLive(ChatPanel, { lang: "fr", community, now: 0 });
    expect(drafted(live)).toBe(false);
    part(live, "chat-input")?.onChange?.({ target: { value: "Bonjour" } });
    expect(drafted(live)).toBe(true);
    part(live, "chat-input")?.onChange?.({ target: { value: "" } });
    expect(drafted(live)).toBe(false);
    live.unmount();
  });

  it("des gènes choisis, pas encore pris", () => {
    const live = mountLive(GenesPanel, {
      state: player({ tier: 4, mutations: [] }),
      lang: "fr",
      families: true,
      community: null,
      title: "Gènes",
      help: { text: "La règle.", gesture: "foldHelpGenes" },
      onOrder: nothing,
      onOpenStore: nothing,
    });
    expect(drafted(live)).toBe(false);
    const grid = propsOf(live.tree(), GeneGrid);
    const open = grid?.grid.flatMap((row) => row.cells).find((cell) => cell.look === "open");
    if (open === undefined) throw new Error("gène ouvert attendu");
    grid?.onTouch(open);
    expect(drafted(live)).toBe(true);
  });

  it("plusieurs dons préparés d'un coup", () => {
    const live = mountLive(AllianceTechs, { state: player(), lang: "fr", onOrder: () => true });
    expect(drafted(live)).toBe(false);
    propsOf(live.tree(), DonationPanel)?.onAsked(3);
    expect(drafted(live)).toBe(true);
    propsOf(live.tree(), DonationPanel)?.onAsked(1);
    expect(drafted(live)).toBe(false);
  });

  it("une guerre à confirmer", () => {
    const state = player();
    const mine = state.alliance?.banner;
    if (mine === undefined) throw new Error("alliance attendue");
    const politics = { ...politicsOf(state), leaders: { [mine]: state.slot } };
    const live = mountLive(PoliticsPanel, {
      state: { ...state, crowd: { cards: [], politics } },
      lang: "fr",
      onOrder: () => true,
    });
    expect(drafted(live)).toBe(false);
    const declare = (): void => {
      parts(live)
        .find((one) => one.props["data-testid"]?.startsWith("declare-") === true)
        ?.props.onClick?.();
    };
    declare();
    expect(drafted(live)).toBe(true);
    declare();
    expect(drafted(live)).toBe(false);
  });

  it("une guerre qui n'est plus à déclarer ne se confirme plus", () => {
    const device = phone([], true, startBackKey);
    device.touch();
    const state = player();
    const mine = state.alliance?.banner;
    const foe = BANNER_IDS.find((id) => id !== mine);
    if (mine === undefined || foe === undefined) throw new Error("alliances attendues");
    const seen = (wars: readonly (readonly [BannerId, BannerId])[]) => ({
      state: {
        ...state,
        crowd: {
          cards: [],
          politics: { ...politicsOf(state), leaders: { [mine]: state.slot }, wars },
        },
      },
      lang: "fr" as const,
      onOrder: () => true,
    });
    const live = mountLive(PoliticsPanel, seen([]));
    part(live, `declare-${foe}`)?.onClick?.();
    expect(drafted(live)).toBe(true);
    live.set(seen([[foe, mine]]));
    expect(drafted(live)).toBe(false);
    device.back();
    expect(device.key.isLast()).toBe(true);
  });

  it("une heure de nuit changée, pas encore posée", () => {
    const live = mountLive(DefensePanel, { state: player(), lang: "fr", onOrder: () => true });
    expect(drafted(live)).toBe(false);
    const list = parts(live).find((one) => one.type === "select")?.props;
    list?.onChange?.({ target: { value: "4" } });
    expect(drafted(live)).toBe(true);
    list?.onChange?.({ target: { value: String(list.value) } });
    expect(drafted(live)).toBe(false);
  });

  it("un organite soulevé sur la plaque", () => {
    const live = mountLive(Slide, {
      state: player(),
      lang: "fr",
      shown: true,
      onPick: nothing,
      onOpen: nothing,
      onOrder: () => true,
      look: SLIDE_LOOK_DEFAULT,
      onLook: nothing,
      panel: null,
      onPanel: nothing,
      aimed: null,
      onLift: nothing,
      tip: null,
      children: null,
    });
    expect(drafted(live)).toBe(false);
    propsOf(live.tree(), SlideLayer)?.onHold(true);
    expect(drafted(live)).toBe(true);
    propsOf(live.tree(), SlideLayer)?.onHold(false);
    expect(drafted(live)).toBe(false);
  });
});
