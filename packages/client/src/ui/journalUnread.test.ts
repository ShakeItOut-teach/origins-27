import { createPlayer } from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import type * as React from "react";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { JournalSheet } from "./JournalSheet";
import { BattleSheet } from "./LazyBattleSheet";
import { propsOf, walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const NOW = 10_000_000;
const SEEN = NOW - 1_000_000;

const report = (kind: Report["kind"], ago: number, who = ""): Report => ({
  at: NOW - ago,
  kind,
  won: true,
  who,
  sugar: 0,
  bricks: 0,
  proteins: 0,
  lost: 0,
  troops: 0,
});
const REPORTS = [
  report("raid", 1, "o:12"),
  report("hunt", 2, "h:1:2"),
  report("harvest", 3),
  report("harvest", 4),
  report("spy", 5, "o:14"),
  report("raid", 2_000_000, "o:15"),
];

interface Row {
  readonly report?: Report;
  readonly group?: { readonly reports: readonly Report[] };
  readonly fresh?: boolean;
  readonly onRead?: (report: Report) => void;
  readonly onUnfold?: () => void;
}

function visit(reports: readonly Report[] = REPORTS) {
  const state: PlayerState = { ...createPlayer(7, 0, NOW), reports };
  const props = (next: PlayerState) => ({
    state: next,
    lang: "fr" as const,
    isNew: (one: Report) => one.at > SEEN,
    onClose: () => undefined,
  });
  const view = mountLive(JournalSheet, props(state));
  const rows = (): Row[] =>
    (walk(view.tree()) as ReactElement<Row>[])
      .map((one) => one.props)
      .filter((one) => one.onRead !== undefined && (one.report ?? one.group) !== undefined);
  return {
    rows,
    marks: () => rows().map((row) => row.fresh),
    sheet: () => propsOf(view.tree(), BattleSheet),
    tick: (next: readonly Report[]) => {
      view.set(props({ ...state, now: state.now + 1000, reports: next }));
    },
  };
}

describe("la marque « nouveau » part quand on ouvre le rapport (ADR 0177)", () => {
  it("dès l'ouverture, sur ce rapport seul, et elle ne revient pas au retour", () => {
    const { rows, marks, sheet } = visit();
    expect(marks()).toEqual([true, true, true, true, false]);
    rows()[0]?.onRead?.(REPORTS[0] as Report);
    expect(sheet()?.report).toBe(REPORTS[0]);
    expect(marks()).toEqual([false, true, true, true, false]);
    sheet()?.onClose();
    expect(marks()).toEqual([false, true, true, true, false]);
  });

  it("un groupe de récoltes la perd quand on le déplie", () => {
    const { rows, marks } = visit();
    rows()[2]?.onUnfold?.();
    expect(marks()).toEqual([true, true, false, true, false]);
  });

  it("un état rechargé du serveur, aux rapports recopiés, ne la rallume pas ; un nouveau venu l'a", () => {
    const { rows, marks, tick } = visit();
    rows()[0]?.onRead?.(REPORTS[0] as Report);
    const copy = REPORTS.map((one) => ({ ...one }));
    tick(copy);
    expect(marks()[0]).toBe(false);
    tick([{ ...report("raid", 0, "o:12"), at: NOW + 500 }, ...copy]);
    expect(marks().slice(0, 2)).toEqual([true, false]);
  });
});
