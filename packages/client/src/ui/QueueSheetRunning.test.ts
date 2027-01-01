import { MICRO, applyOrder, createPlayer, serializeState } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { Order } from "@o27/data";
import type * as React from "react";
import { createElement, isValidElement } from "react";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { queueLegend } from "../game/cellLegend";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { answersIn, mountLive } from "../game/liveHooks.fixture";
import { neverRefused } from "../game/orderQueue";
import type { ListenRefusals } from "../game/orderQueue";
import { OrderRefusals } from "../game/orderRefusals";
import { createStore } from "../game/store";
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
const OPENS = BALANCE.boost.tier;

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
      durationMs: 3 * HOUR + 20 * MINUTE,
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
      onOrder: () => true,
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

function finishing(first: PlayerState, accepts = true) {
  let state = first;
  const sent: Order[] = [];
  const onOrder = (order: Order): boolean => {
    sent.push(order);
    if (!accepts) return false;
    const step = applyOrder(state, order, state.now);
    if (step.ok) state = step.state;
    return step.ok;
  };
  const props = () => ({
    ...{ state, onOrder, onClose: () => undefined, returnFocus: () => null },
    lang: "fr" as const,
  });
  const sheet = mountLive(QueueSheet, props());
  const inside = () => {
    const dialog = sheet.tree() as ReactElement<{ children: (id: string) => ReactNode }>;
    return walk(dialog.props.children("t"));
  };
  const toolsProps = () => {
    const found = inside().find((one) => one.type === BoostTools);
    if (found === undefined) throw new Error("pas de bouton pour finir");
    return found.props as Parameters<typeof BoostTools>[0];
  };
  const tools = mountLive(BoostTools, toolsProps());
  return {
    sent,
    state: () => state,
    told: () =>
      walk(tools.tree()).some(
        (one) =>
          (one.props as { readonly "data-testid"?: string })["data-testid"] ===
          "boost-refused-construction",
      ),
    become: (next: PlayerState) => {
      state = next;
      sheet.set(props());
      tools.set(toolsProps());
    },
    head: (): unknown => {
      const list = inside().find((one) => one.type === "ol");
      return (list?.props.children as readonly unknown[] | undefined)?.[0];
    },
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
  held._currentValue = neverRefused;
});

const held = OrderRefusals as unknown as { _currentValue: ListenRefusals };

function served(first: PlayerState) {
  const answers: ((reply: { state: PlayerState; code: string }) => void)[] = [];
  const store = createStore({
    clock: () => NOW,
    storage: { getItem: () => serializeState(first), setItem: () => undefined },
    newSeed: () => 1,
    newId: () => "o-1",
    remote: {
      fetchState: () => Promise.reject(new Error("pas de visite")),
      sendOrder: () =>
        new Promise((answer) => {
          answers.push(({ state, code }) => {
            answer({ state, refused: true, code });
          });
        }),
    },
  });
  held._currentValue = store.onRefused;
  const open = (state: PlayerState = store.getState()) => {
    const sheet = mountLive(QueueSheet, {
      ...{ state, lang: "fr" as const, onClose: () => undefined, returnFocus: () => null },
      onOrder: (order: Order) => store.send(order).ok,
    });
    const dialog = sheet.tree() as ReactElement<{ children: (id: string) => ReactNode }>;
    const found = walk(dialog.props.children("t")).find((one) => one.type === BoostTools);
    if (found === undefined) throw new Error("pas de bouton pour finir");
    const tools = mountLive(BoostTools, found.props as Parameters<typeof BoostTools>[0]);
    const nodes = () => walk(tools.tree()) as Pressed[];
    return {
      finish: () => {
        nodes()
          .find((one) => one.props["data-testid"] === "boost-whole-construction")
          ?.props.onClick({ timeStamp: 1000 });
      },
      told: (): string | null => {
        const line = nodes().find(
          (one) => one.props["data-testid"] === "boost-refused-construction",
        ) as ReactElement<{ readonly children?: unknown }> | undefined;
        return line === undefined ? null : String(line.props.children);
      },
      close: tools.unmount,
    };
  };
  const refuse = async (state: PlayerState, code: string): Promise<void> => {
    answers.shift()?.({ state, code });
    await answersIn();
  };
  return { store, open, refuse };
}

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

  it("ne compte pas un ordre d'accélérateur refusé", () => {
    finishing(working(), false).touch("boost-whole-construction", 1000);
    expect(pendingGestures(shelf)).toEqual({});
  });

  it("la ligne en tête garde sa place et sa clé quand le suivant y monte", () => {
    const player = finishing(working());
    for (const turn of [0, 1]) {
      if (turn === 1) player.touch("boost-whole-construction", 1000);
      const head = player.head();
      expect(isValidElement(head), String(turn)).toBe(true);
      const li = head as ReactElement<{ readonly "data-testid"?: string }>;
      expect(li.type).toBe("li");
      expect(li.props["data-testid"]).toBe("build-queue-running");
      expect(li.key).toBeNull();
      expect(walk(li).some((one) => one.type === BoostTools)).toBe(true);
    }
    expect(player.state().construction).toMatchObject({ organelle: "vacuole", toLevel: 7 });
  });

  it("la phrase de refus s'efface quand un autre chantier monte en tête", () => {
    const player = finishing(working(), false);
    player.touch("boost-whole-construction", 1000);
    expect(player.told()).toBe(true);
    const next = working().buildQueue;
    player.become(
      working({
        construction: {
          organelle: "vacuole",
          toLevel: 7,
          endsAt: NOW + HOUR,
          durationMs: HOUR,
          helped: false,
        },
        buildQueue: next.slice(1),
      }),
    );
    expect(player.told()).toBe(false);
  });

  it("« Finir » refusé par le serveur, la fiche fermée : dit à sa réouverture, sans rien prêter au chantier suivant", async () => {
    const alone = working({ buildQueue: [] });
    const again = served(alone);
    const first = again.open();
    first.finish();
    expect(again.store.getState().construction).toBeNull();
    first.close();
    await again.refuse(alone, "noBoost");
    expect(again.open().told()).toBe(
      "Rien n’a été accéléré\u00A0: vos accélérateurs ne suffisent plus. Les coffres en donnent, l’aide dit quand ils servent.",
    );

    const later = served(alone);
    const sheet = later.open();
    sheet.finish();
    sheet.close();
    await later.refuse(working({ buildQueue: [], construction: null }), "nothingToBoost");
    const next = working({
      buildQueue: [],
      construction: {
        organelle: "vacuole",
        toLevel: 7,
        endsAt: NOW + HOUR,
        durationMs: HOUR,
        helped: false,
      },
    });
    expect(later.open(next).told()).toBe(
      "Rien n’a été dépensé\u00A0: ce chantier n’était plus en cours.",
    );
  });

  it("aucun bouton ni légende des accélérateurs avant leur palier (F-03)", () => {
    const before = working({ tier: OPENS - 1, startBoostMs: 0 });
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

describe("le « ? » de la fiche de la file (G-60)", () => {
  const iconsOf = (html: string): string[] => [
    ...new Set(
      [...html.matchAll(/data-(?:icon|glyph)="([^"]+)"/g)]
        .map((one) => one[1] ?? "")
        .filter((icon) => !["help", "close"].includes(icon)),
    ),
  ];
  const namedOf = (state: PlayerState): string[] =>
    queueLegend(state, "fr")
      .map(({ id }) => id)
      .filter((id) => id !== "level");

  it("la file vidée, son « ? » ne nomme plus le bouton qui retire (G-60)", () => {
    const alone = working({ buildQueue: [] });
    const html = shown(alone);
    expect(html).not.toContain('data-icon="remove"');
    expect(namedOf(alone)).not.toContain("remove");
    for (const icon of iconsOf(html)) expect(namedOf(alone), icon).toContain(icon);
    for (const id of namedOf(alone)) expect(iconsOf(html), id).toContain(id);
    expect(namedOf(working())).toContain("remove");
  });

  it("son « ? » nomme les icônes dans l'ordre où elles paraissent", () => {
    expect(namedOf(working())).toEqual(iconsOf(shown(working())));
    const named = namedOf(working());
    expect(named.indexOf("boost")).toBeLessThan(named.indexOf("organelle-vacuole"));
    expect(named.indexOf("boost")).toBeLessThan(named.indexOf("sugar"));
  });
});

function ends(leftMs: number): PlayerState["construction"] {
  return {
    organelle: "mitochondrion",
    toLevel: 4,
    endsAt: NOW + leftMs,
    durationMs: leftMs,
    helped: false,
  };
}
