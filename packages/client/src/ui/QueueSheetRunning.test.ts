import { MICRO, applyOrder, createPlayer, orderTier } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import type * as React from "react";
import { createElement } from "react";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { queueLegend } from "../game/cellLegend";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { mountLive } from "../game/liveHooks.fixture";
import { BoostTools } from "./BoostTools";
import { walk } from "./heldHooks.fixture";
import { QueueSheet } from "./QueueSheet";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const NOW = Date.UTC(2026, 11, 7, 9, 0);
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const OPENS = orderTier("useBoost");

function working(more: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, NOW - 86_400_000, NOW);
  return {
    ...base,
    tier: OPENS,
    boostMs: 135 * HOUR,
    organelles: { ...base.organelles, mitochondrion: 3, vacuole: 6, nucleus: 4 },
    construction: {
      organelle: "mitochondrion",
      toLevel: 4,
      endsAt: NOW + 3 * HOUR + 20 * MINUTE,
      helped: false,
    },
    buildQueue: [
      { organelle: "vacuole", toLevel: 7, paid: { sugar: 1200 * MICRO, bricks: 300 * MICRO } },
      { organelle: "mitochondrion", toLevel: 5, paid: { sugar: 2500 * MICRO, bricks: 0 } },
    ],
    ...more,
  };
}

const shown = (state: PlayerState, lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(
    createElement(QueueSheet, {
      state,
      lang,
      onOrder: () => undefined,
      onClose: () => undefined,
      returnFocus: () => null,
    }),
  );

const runningOf = (html: string): string =>
  /<li[^>]*data-testid="build-queue-running"[\s\S]*?<\/li>/.exec(html)?.[0] ?? "";

const words = (html: string): string[] =>
  [...html.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map(
    ([, inside = ""]) => inside.replace(/<[^>]*>/g, "|").split("|")[0] ?? "",
  );

type Pressed = ReactElement<{
  readonly "data-testid"?: string;
  readonly onClick: (event: { readonly timeStamp: number }) => void;
}>;

function finishing(first: PlayerState) {
  let state = first;
  const sent: Order[] = [];
  const onOrder = (order: Order): void => {
    sent.push(order);
    const step = applyOrder(state, order, state.now);
    if (step.ok) state = step.state;
  };
  const props = () => ({
    ...{ state, onOrder, onClose: () => undefined, returnFocus: () => null },
    lang: "fr" as const,
  });
  const sheet = mountLive(QueueSheet, props());
  const toolsProps = () => {
    const dialog = sheet.tree() as ReactElement<{ children: (id: string) => ReactNode }>;
    const found = walk(dialog.props.children("t")).find((one) => one.type === BoostTools);
    if (found === undefined) throw new Error("pas de bouton pour finir");
    return found.props as Parameters<typeof BoostTools>[0];
  };
  const tools = mountLive(BoostTools, toolsProps());
  return {
    sent,
    state: () => state,
    touch: (id: string, timeStamp: number) => {
      const button = (walk(tools.tree()) as Pressed[]).find(
        (one) => one.props["data-testid"] === id,
      );
      if (button === undefined) throw new Error(`pas de bouton ${id}`);
      button.props.onClick({ timeStamp });
      sheet.set(props());
      tools.set(toolsProps());
    },
  };
}

const items = new Map<string, string>();
const shelf = {
  getItem: (key: string) => items.get(key) ?? null,
  setItem: (key: string, value: string) => {
    items.set(key, value);
  },
};

beforeEach(() => {
  countGesturesOn(shelf);
});

afterEach(() => {
  countGesturesOn(null);
  items.clear();
});

describe("le chantier en cours, en tête de la fiche de la file", () => {
  it("paraît en tête, sans rang : l'organite, le niveau visé, le temps qui reste et l'heure de fin", () => {
    const html = shown(working());
    const running = runningOf(html);
    expect(running).not.toBe("");
    expect(html.indexOf("build-queue-running")).toBeLessThan(html.indexOf("build-queue-line"));
    expect(running).toContain('aria-label="Mitochondrie, vers le niveau 4"');
    expect(running).toContain('aria-label="Chantier en cours, encore 3 h 20"');
    expect(running).toMatch(/aria-label="Fin vers [^"]+"/);
    expect(running).toMatch(/data-icon="time"[\s\S]*data-icon="clock"/);
    expect(running).not.toContain("queue-sheet-rank");
    expect(html.match(/data-testid="build-queue-line"/g)).toHaveLength(2);
  });

  it("porte les boutons des accélérateurs : une heure, ou finir", () => {
    expect(words(runningOf(shown(working())))).toEqual(["Accélérer de 1 h", "Finir"]);
    expect(words(runningOf(shown(working(), "en")))).toEqual(["Speed up by 1 h", "Finish"]);
    const short = working({ boostMs: 14 * HOUR, construction: ends(30 * HOUR) });
    expect(words(runningOf(shown(short)))).toEqual(["Accélérer de 1 h", "Accélérer de 14 h"]);
    expect(words(runningOf(shown(working({ construction: ends(40 * MINUTE) }))))).toEqual([
      "Finir",
    ]);
  });

  it("« Finir » finit le chantier en cours par l'ordre des accélérateurs, et le suivant monte en tête", () => {
    const player = finishing(working());
    player.touch("boost-whole-construction", 1000);
    expect(player.sent).toEqual([
      {
        type: "useBoost",
        target: "construction",
        through: { goal: "finish", what: "mitochondrion", level: 4 },
      },
    ]);
    expect(player.state().organelles.mitochondrion).toBe(4);
    expect(player.state().construction).toMatchObject({ organelle: "vacuole", toLevel: 7 });
    expect(runningOf(shown(player.state()))).toContain('aria-label="Vacuole, vers le niveau 7"');
  });

  it("un toucher de plus, trop rapide, n'entame pas le chantier monté en tête", () => {
    const player = finishing(working());
    player.touch("boost-whole-construction", 1000);
    const once = player.state();
    player.touch("boost-whole-construction", 1150);
    expect(player.sent).toHaveLength(1);
    expect(player.state()).toEqual(once);
  });

  it("compte le geste de la file, en plus de ceux du serveur (C-17)", () => {
    finishing(working()).touch("boost-whole-construction", 1000);
    expect(pendingGestures(shelf)).toEqual({ queueBoost: 1 });
  });

  it("aucun bouton ni légende des accélérateurs avant leur palier (F-03)", () => {
    const before = working({ tier: OPENS - 1 });
    expect(runningOf(shown(before))).not.toBe("");
    expect(runningOf(shown(before))).not.toContain("<button");
    expect(queueLegend(before, "fr").map(({ id }) => id)).not.toContain("boost");
    expect(queueLegend(working(), "fr").map(({ id }) => id)).toContain("boost");
  });

  it("sans accélérateur, la ligne reste, sans bouton, jamais un bouton éteint (F-03)", () => {
    const none = shown(working({ boostMs: 0 }));
    expect(runningOf(none)).not.toBe("");
    expect(runningOf(none)).not.toContain("<button");
    expect(none).not.toContain("disabled");
    expect(queueLegend(working({ boostMs: 0 }), "fr").map(({ id }) => id)).not.toContain("boost");
  });

  it("sans chantier en cours, ni ligne en tête ni bouton", () => {
    const html = shown(working({ construction: null }));
    expect(runningOf(html)).toBe("");
    expect(html).not.toContain('data-testid="boost-');
    expect(html.match(/data-testid="build-queue-line"/g)).toHaveLength(2);
  });

  it("son « ? » nomme les icônes de la ligne en tête et le signe de l'accélérateur (G-60)", () => {
    const html = shown(working());
    const icons = new Set(
      [...html.matchAll(/data-icon="([^"]+)"/g)]
        .map((one) => one[1] ?? "")
        .filter((icon) => !["help", "close"].includes(icon)),
    );
    const named = queueLegend(working(), "fr").map(({ id }) => id);
    for (const icon of icons) expect(named, icon).toContain(icon);
    expect(icons).toContain("boost");
  });
});

function ends(leftMs: number): PlayerState["construction"] {
  return { organelle: "mitochondrion", toLevel: 4, endsAt: NOW + leftMs, helped: false };
}
