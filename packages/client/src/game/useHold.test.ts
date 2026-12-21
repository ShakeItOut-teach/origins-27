import { describe, expect, it } from "vitest";
import { pressHold } from "./pressHold";
import { holdHandlers } from "./useHold";

/** Un bouton d'essai, et une attente qu'on déclenche à la main. */
function harness() {
  const trigger = { id: "noyau" } as unknown as HTMLElement;
  let fire: (() => void) | null = null;
  const opened: HTMLElement[] = [];
  const handlers = holdHandlers(
    (onHold) =>
      pressHold((_ms, then) => {
        fire = then;
        return () => {
          fire = null;
        };
      }, onHold),
    (on) => opened.push(on),
  );
  const pointer = (button = 0, x = 50, y = 50) => ({
    button,
    clientX: x,
    clientY: y,
    currentTarget: trigger,
  });
  let stopped = 0;
  const event = {
    currentTarget: trigger,
    preventDefault: () => (stopped += 1),
    stopPropagation: () => (stopped += 1),
  };
  return {
    handlers,
    trigger,
    opened,
    pointer,
    event,
    fire: () => {
      fire?.();
    },
    stopped: () => stopped,
  };
}

describe("l'appui long du noyau ouvre son menu (ADR 0150)", () => {
  it("le doigt gardé ouvre le menu sous le noyau ; le clic qui suit n'ouvre pas sa page", () => {
    const { handlers, trigger, opened, pointer, event, fire, stopped } = harness();
    handlers.onPointerDown(pointer());
    fire();
    handlers.onPointerUp();
    expect(opened).toEqual([trigger]);
    handlers.onClickCapture(event);
    expect(stopped()).toBe(2);
  });

  it("un toucher court garde son effet : pas de menu, le clic passe", () => {
    const { handlers, opened, pointer, event, fire, stopped } = harness();
    handlers.onPointerDown(pointer());
    handlers.onPointerUp();
    fire();
    handlers.onClickCapture(event);
    expect(opened).toEqual([]);
    expect(stopped()).toBe(0);
  });

  it("un doigt qui part, ou qui défile, n'ouvre rien", () => {
    for (const leave of ["move", "leave", "cancel"] as const) {
      const { handlers, opened, pointer, fire } = harness();
      handlers.onPointerDown(pointer());
      if (leave === "move") handlers.onPointerMove(pointer(0, 50, 90));
      if (leave === "leave") handlers.onPointerLeave();
      if (leave === "cancel") handlers.onPointerCancel();
      fire();
      expect(opened, leave).toEqual([]);
    }
  });

  it("le clic droit et la touche Menu (Maj+F10) l'ouvrent sans attendre, à la place du menu du navigateur", () => {
    const { handlers, trigger, opened, pointer, event, stopped } = harness();
    handlers.onPointerDown(pointer(2));
    handlers.onContextMenu(event);
    expect(opened).toEqual([trigger]);
    expect(stopped()).toBe(1);
  });

  it("Android envoie aussi le menu contextuel après l'appui long : le menu ne s'ouvre qu'une fois", () => {
    // La minuterie d'abord, puis le menu contextuel.
    const first = harness();
    first.handlers.onPointerDown(first.pointer());
    first.fire();
    first.handlers.onContextMenu(first.event);
    expect(first.opened).toEqual([first.trigger]);
    // Le menu contextuel d'abord : l'attente s'arrête, la minuterie n'ouvre plus rien.
    const second = harness();
    second.handlers.onPointerDown(second.pointer());
    second.handlers.onContextMenu(second.event);
    second.fire();
    expect(second.opened).toEqual([second.trigger]);
  });

  it("le doigt levé, le clic droit suivant ouvre de nouveau", () => {
    const { handlers, trigger, opened, pointer, event, fire } = harness();
    handlers.onPointerDown(pointer());
    fire();
    handlers.onPointerUp();
    handlers.onPointerDown(pointer(2));
    handlers.onContextMenu(event);
    expect(opened).toEqual([trigger, trigger]);
  });

  it("un appui long resté sans doigt levé n'avale pas le clic droit suivant", () => {
    const { handlers, trigger, opened, pointer, event, fire } = harness();
    handlers.onPointerDown(pointer());
    fire();
    handlers.onPointerDown(pointer(2));
    handlers.onContextMenu(event);
    expect(opened).toEqual([trigger, trigger]);
  });
});
