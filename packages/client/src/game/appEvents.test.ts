import { createPlayer } from "@o27/core";
import type { GameEvent } from "@o27/core";
import { createElement } from "react";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { MomentNotes } from "../ui/MomentNotes";
import { noteEvents } from "./appEvents";
import type { AppNotes } from "./appEvents";
import { guideDesk } from "./guideDesk";
import { readSheet } from "./tokenSheet.fixture";

type Shown = ComponentProps<typeof MomentNotes>;

const notes = () =>
  ({
    ...{ losses: vi.fn(), hunts: vi.fn(), landed: vi.fn(), enlisted: vi.fn() },
    ...{ hitAt: vi.fn(), beast: vi.fn(), done: vi.fn(), starved: vi.fn() },
  }) satisfies AppNotes;

const EVENTS = [
  { type: "allianceJoined", banner: "crimson", auto: true },
  { type: "apexReached", place: 3 },
  { type: "leviathanRepelled" },
  { type: "attackSuffered", at: 5 },
  { type: "troopsStarved", count: 2 },
] as unknown as readonly GameEvent[];

const heard = () => {
  const set = notes();
  noteEvents(EVENTS, set);
  return Object.entries(set)
    .filter(([, one]) => one.mock.calls.length > 0)
    .map(([name]) => name)
    .sort();
};

afterEach(() => {
  guideDesk().stop();
});

it("guide en cours : le recrutement d'office est gardé, la chasse et la perte ne le sont pas", () => {
  guideDesk().begin();
  expect(heard()).toEqual(["beast", "done", "enlisted", "hitAt", "landed", "starved"]);
  const set = notes();
  noteEvents(EVENTS, set);
  expect(set.enlisted).toHaveBeenCalledWith({ banner: "crimson", auto: true });
});

it("guide fermé : chaque événement dit sa note", () => {
  const all = ["beast", "done", "enlisted", "hitAt", "hunts", "landed", "losses", "starved"];
  expect(heard()).toEqual(all);
});

it("les notes attendent la fin du guide pour paraître", () => {
  const moments = {
    ...{ doneNote: null, starved: 2, contest: null, landed: 3 },
    ...{ enlisted: null, beastNote: null, huntNote: null, loss: null },
  };
  const close = Object.fromEntries(Object.keys(moments).map((key) => [key, () => undefined]));
  const props = {
    lang: "fr",
    state: createPlayer(7, 0, 0, { worldSeed: 27, slot: 4 }),
    moments,
    close,
  } as unknown as Shown;
  const draw = (hushed: boolean) =>
    renderToStaticMarkup(createElement(MomentNotes, { ...props, hushed }));
  expect(draw(false)).toContain("starve-note");
  expect(draw(true)).toBe("");
  expect(readSheet("../App.tsx")).toMatch(/<MomentNotes\s+\{\.\.\.\{[^}]*hushed: guide\.on/);
});
