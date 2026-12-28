import type * as React from "react";
import { isValidElement } from "react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { createQuestTrip } from "../game/questTrip";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { Dialog } from "./Dialog";
import { propsOf, walk } from "./heldHooks.fixture";
import { NoteHead } from "./NoteHead";
import { QuestTripNote } from "./QuestTripNote";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

interface Pressed {
  readonly "data-testid"?: string;
  readonly onClick?: () => void;
  readonly children?: unknown;
}

const clock = { now: 0 };

function show(lang: Lang = "fr", busy = { now: false }) {
  vi.stubGlobal("document", {
    body: {},
    documentElement: null,
    querySelector: () => (busy.now ? {} : null),
  });
  let look = (): void => undefined;
  vi.stubGlobal(
    "MutationObserver",
    class {
      constructor(run: () => void) {
        look = run;
      }
      readonly observe = (): void => undefined;
      readonly disconnect = (): void => undefined;
    },
  );
  const trip = createQuestTrip(null);
  const onClose = vi.fn();
  const props = { lang, onClose, trip };
  const live = mountLive(QuestTripNote, { ...props, isHeld: false });
  const content = (): readonly ReactElement[] => {
    const inside = propsOf(live.tree(), Dialog)?.children as
      ((title: string, text: string) => unknown) | undefined;
    return walk(inside?.("titre", "texte"));
  };
  const button = (id: string): Pressed | undefined =>
    (content() as ReactElement<Pressed>[]).find((one) => one.props["data-testid"] === id)?.props;
  return {
    live,
    hold: (isHeld: boolean) => {
      live.set({ ...props, isHeld });
    },
    trip,
    onClose,
    content,
    button,
    look: () => {
      look();
    },
  };
}

describe("la fenêtre du troisième coffre (ADR 0239)", () => {
  beforeEach(() => {
    clock.now = 0;
    vi.stubGlobal("performance", { now: () => clock.now });
    vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: () => "0.3s" }));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("dit la règle, où la couper, et propose « Continuer » puis « Ne plus m'y mener »", () => {
    const { content, button, trip } = show();
    const said = content().filter((one) => one.type === "p");
    expect(said.map((one) => (one.props as Pressed).children)).toEqual([
      "Une quête finie vous mène au coffre. Cela se coupe dans les Réglages.",
    ]);
    expect(button("quest-trip-keep")?.children).toBe("Continuer");
    expect(button("quest-trip-stop")?.children).toBe("Ne plus m’y mener");
    expect(trip.get().told).toBe(true);
  });

  it("se lit aussi en anglais", () => {
    const { button } = show("en");
    expect(button("quest-trip-stop")?.children).toBe("Stop taking me there");
    expect(translate("en", "questTrip.text")).toContain("Settings");
  });

  it("attend qu'une autre fenêtre se ferme ; tant qu'elle ne se montre pas, elle n'est pas dite", () => {
    const busy = { now: true };
    const { live, trip, look } = show("fr", busy);
    expect(live.tree()).toBeNull();
    expect(trip.get().told).toBe(false);
    busy.now = false;
    look();
    expect(isValidElement(live.tree())).toBe(true);
    expect(trip.get().told).toBe(true);
  });

  it("libérée puis retenue dans le même rendu, elle ne passe pas devant", () => {
    const busy = { now: true };
    const { live, trip, look, hold } = show("fr", busy);
    expect(live.tree()).toBeNull();
    busy.now = false;
    look();
    hold(true);
    expect(live.tree()).toBeNull();
    expect(trip.get().told).toBe(false);
    hold(false);
    expect(isValidElement(live.tree())).toBe(true);
    expect(trip.get().told).toBe(true);
  });

  it("« Continuer », la croix, Échap et le voile la ferment sans rien couper", () => {
    const { live, trip, onClose, content, button } = show();
    clock.now = 400;
    button("quest-trip-keep")?.onClick?.();
    propsOf(live.tree(), Dialog)?.close?.onClose();
    const head = content().find((one) => one.type === NoteHead);
    (head?.props as { onClose: () => void }).onClose();
    expect(onClose).toHaveBeenCalledTimes(3);
    expect(trip.get().on).toBe(true);
  });

  it("« Ne plus m'y mener » coupe le réglage et ferme", () => {
    const { trip, onClose, button } = show();
    clock.now = 400;
    button("quest-trip-stop")?.onClick?.();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(trip.get().on).toBe(false);
  });

  it("un toucher parti avant qu'elle se pose ne choisit rien", () => {
    const { trip, onClose, button } = show();
    button("quest-trip-stop")?.onClick?.();
    button("quest-trip-keep")?.onClick?.();
    expect(onClose).not.toHaveBeenCalled();
    expect(trip.get().on).toBe(true);
  });
});
