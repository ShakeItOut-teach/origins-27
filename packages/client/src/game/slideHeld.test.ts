import { describe, expect, it } from "vitest";
import { heldTouch, keepHeld, touchedPlace } from "./slideHeld";
import type { TouchedPlace } from "./slideHeld";

function harness(afterLift = false) {
  let pending = afterLift;
  const done: string[] = [];
  const ways = {
    swallow: () => {
      const was = pending;
      pending = false;
      return was;
    },
    release: () => done.push("release"),
    leave: () => done.push("leave"),
  };
  const send = (type: string, place: TouchedPlace): string[] => {
    const stops: string[] = [];
    heldTouch(
      {
        type,
        preventDefault: () => stops.push("prevent"),
        stopPropagation: () => stops.push("stop"),
      },
      place,
      ways,
    );
    return stops;
  };
  return { done, send, ways };
}

const under = (...matches: string[]) => ({
  closest: (selector: string) =>
    selector.split(",").some((one) => matches.includes(one.trim())) ? {} : null,
});

describe("un organite pris, posé d'un toucher (ADR 0178)", () => {
  it("dit où tombe un toucher : la plaque, un onglet ou une fenêtre, ailleurs", () => {
    expect(touchedPlace(under("[data-slide-spot]"))).toBe("spot");
    expect(touchedPlace(under("[role=tablist]"))).toBe("through");
    expect(touchedPlace(under())).toBe("elsewhere");
    expect(touchedPlace(null)).toBe("elsewhere");
  });

  it("un toucher sur la plaque lui arrive, et l'organite reste pris jusque-là", () => {
    const { done, send } = harness();
    expect(send("pointerdown", "spot")).toEqual([]);
    expect(send("click", "spot")).toEqual([]);
    expect(done).toEqual([]);
  });

  it("un toucher ailleurs le repose et n'ouvre rien, ni appui ni clic", () => {
    const { done, send } = harness();
    expect(send("pointerdown", "elsewhere")).toEqual(["stop"]);
    expect(done).toEqual([]);
    expect(send("click", "elsewhere")).toEqual(["stop", "prevent"]);
    expect(done).toEqual(["release"]);
  });

  it("un appui long ailleurs n'ouvre aucun menu", () => {
    const { done, send } = harness();
    expect(send("contextmenu", "elsewhere")).toEqual(["prevent", "stop"]);
    expect(done).toEqual(["release"]);
  });

  it("un onglet touché le repose et s'ouvre", () => {
    const { done, send } = harness();
    expect(send("pointerdown", "through")).toEqual([]);
    expect(send("click", "through")).toEqual([]);
    expect(done).toEqual(["release"]);
  });

  it("le clic qui suit le soulèvement ne le repose pas ; le toucher suivant, si", () => {
    const { done, send } = harness(true);
    expect(send("click", "elsewhere")).toEqual(["prevent", "stop"]);
    expect(done).toEqual([]);
    send("click", "elsewhere");
    expect(done).toEqual(["release"]);
  });

  it("sans clic après le soulèvement, le premier toucher n'est pas avalé", () => {
    const { done, send } = harness(true);
    send("pointerdown", "elsewhere");
    send("click", "elsewhere");
    expect(done).toEqual(["release"]);
  });

  it("une fenêtre d'alerte et le voile d'une fenêtre laissent passer le toucher", () => {
    for (const shown of [".veil", ".loss", "[data-tuto-know]"])
      expect(touchedPlace(under(shown)), shown).toBe("through");
    const { done, send } = harness();
    const inAlert = touchedPlace(under(".veil", "[role=alertdialog]"));
    expect(send("pointerdown", inAlert)).toEqual([]);
    expect(send("click", inAlert)).toEqual([]);
    expect(done).toEqual(["release"]);
  });

  it("Échap dans une fenêtre la laisse se fermer, et repose l'organite", () => {
    const { done, ways } = harness();
    const screen = new EventTarget();
    const stop = keepHeld(screen, ways);
    const escape = Object.assign(new Event("keydown"), { key: "Escape" });
    Object.defineProperty(escape, "target", { value: under(".veil") });
    let stopped = 0;
    escape.stopPropagation = () => (stopped += 1);
    screen.dispatchEvent(escape);
    stop();
    expect(stopped).toBe(0);
    expect(done).toEqual(["release"]);
  });

  it("Échap le repose, une autre touche non ; reposé, plus rien n'écoute", () => {
    const { done, ways } = harness();
    const screen = new EventTarget();
    const stop = keepHeld(screen, ways);
    const press = (key: string): void => {
      screen.dispatchEvent(Object.assign(new Event("keydown"), { key }));
    };
    press("a");
    expect(done).toEqual([]);
    press("Escape");
    expect(done).toEqual(["leave"]);
    screen.dispatchEvent(new Event("click", { cancelable: true }));
    expect(done).toEqual(["leave", "release"]);
    stop();
    press("Escape");
    screen.dispatchEvent(new Event("click", { cancelable: true }));
    expect(done).toEqual(["leave", "release"]);
  });
});
