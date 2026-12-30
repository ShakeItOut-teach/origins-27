import type * as React from "react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { startBackKey } from "../game/backKey";
import { readSheet } from "../game/tokenSheet.fixture";
import { declared } from "../game/sheetRules";
import { walk } from "./heldHooks.fixture";
import { NameForm } from "./NameForm";
import { NameHead } from "./NameHead";
import { allied } from "../game/neighbours.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

type Listener = (event: object) => void;

function target() {
  const held = new Map<string, Listener>();
  const phase = (type: string, isCapture = false): string => `${type} ${String(isCapture)}`;
  return {
    addEventListener: (type: string, listener: Listener, isCapture?: boolean) =>
      held.set(phase(type, isCapture), listener),
    removeEventListener: (type: string, _: Listener, isCapture?: boolean) =>
      held.delete(phase(type, isCapture)),
    fire: (type: string, event: object = {}) =>
      (held.get(phase(type, true)) ?? held.get(phase(type)))?.(event),
  };
}

const states: unknown[] = [null];
const history = {
  scrollRestoration: "auto" as const,
  get state() {
    return states.at(-1);
  },
  pushState: (state: unknown) => states.push(state),
  replaceState: vi.fn(),
  go: vi.fn(),
};
const page = {
  ...target(),
  visualViewport: null,
  history,
  location: { href: "https://jeu.test/" },
};

beforeEach(() => {
  vi.stubGlobal("window", page);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

function naming(isSending = false): ComponentProps<typeof NameForm>["naming"] {
  return {
    ...{ view: { status: "known", nextAt: null }, writing: null, isSending },
    sent: null,
    ...{ isChanged: false, isQuiet: false, takeFocus: () => true },
    ...{ write: vi.fn(), type: vi.fn(), send: vi.fn(), leave: vi.fn() },
    ...{ retry: vi.fn(), hush: vi.fn() },
  };
}

function shown(isSending = false) {
  const sheet = target();
  const form = { ...target(), closest: () => sheet };
  const field = { focus: vi.fn(), select: vi.fn() };
  const held = naming(isSending);
  const writing = { from: "", typed: "Mirtal", refusal: null };
  const live = mountLive(NameForm, { lang: "fr", naming: held, writing, now: 0 }, (tree) => {
    for (const node of walk(tree)) {
      const { ref } = node.props as { ref?: { current: unknown } };
      if (ref !== undefined) ref.current = node.type === "form" ? form : field;
    }
  });
  return { sheet, field, live, naming: held };
}

const key = (name: string, more = {}) => ({ key: name, stopPropagation: vi.fn(), ...more });

describe("sortir de l'écriture sans fermer la fiche", () => {
  it("le champ reçoit la frappe dès l'ouverture", () => {
    expect(shown().field.focus).toHaveBeenCalledOnce();
  });

  it("Échap hors du champ annule l'écriture, et la fiche ne l'entend pas", () => {
    const { sheet, live, naming: held } = shown();
    const escape = key("Escape");
    sheet.fire("keydown", escape);
    expect(escape.stopPropagation).toHaveBeenCalledOnce();
    expect(held.leave).toHaveBeenCalledOnce();
    sheet.fire("keydown", key("a"));
    sheet.fire("keydown", key("Escape", { isComposing: true }));
    expect(held.leave).toHaveBeenCalledOnce();
    live.unmount();
    sheet.fire("keydown", key("Escape"));
    expect(held.leave).toHaveBeenCalledOnce();
  });

  it("pendant l'envoi, Échap ne ferme ni l'écriture ni la fiche", () => {
    const { sheet, naming: held } = shown(true);
    const escape = key("Escape");
    sheet.fire("keydown", escape);
    expect(escape.stopPropagation).toHaveBeenCalledOnce();
    expect(held.leave).not.toHaveBeenCalled();
  });

  it("la touche retour du téléphone annule l'écriture", () => {
    startBackKey(page, { step: vi.fn(), canQuit: true });
    const { naming: held } = shown();
    page.fire("click");
    states.pop();
    page.fire("popstate");
    expect(held.leave).toHaveBeenCalledOnce();
  });

  it("de retour au Profil, le focus va au crayon, ou au nom s'il n'y est plus", () => {
    const pencil = { focus: vi.fn() };
    const focus = vi.fn();
    const mount = (button: unknown): void => {
      mountLive(NameHead, { state: allied(), lang: "fr", naming: naming() }, (tree) => {
        const { ref } = walk(tree)[0]?.props as { ref: { current: unknown } };
        ref.current = { querySelector: () => button, focus };
      });
    };
    mount(pencil);
    expect([pencil.focus.mock.calls.length, focus.mock.calls.length]).toEqual([1, 0]);
    mount(null);
    expect(focus).toHaveBeenCalledOnce();
  });
});

describe("les feuilles de style du nom", () => {
  const form = readSheet("../ui/NameForm.css");
  const head = readSheet("../ui/NameHead.css");

  it("les deux boutons se posent au-dessus du clavier, et rien ne bouge quand la phrase change", () => {
    expect(declared(form, ".name-actions", "position")).toBe("sticky");
    expect(declared(form, ".name-actions", "bottom")).toBe("var(--keyboard)");
    expect(declared(form, ".name-said", "min-height")).toBe("calc(2 * 1.35 * var(--font-size-2))");
  });

  it("le bouton du crayon couvre aussi le nom", () => {
    expect(declared(head, ".name-words", "grid-area")).toBe("1 / 1");
    expect(declared(head, ".name-edit", "grid-area")).toBe("1 / 1 / 2 / 3");
    expect(declared(head, ".name-edit", "position")).toBeNull();
    expect(declared(head, ".name-edit", "background")).toBe("transparent");
  });

  it("seul un nom d'espèce est en italique, et un nom large passe à la ligne", () => {
    expect(declared(head, ".name-own", "font-style")).not.toBe("italic");
    expect(declared(head, ".name-own.is-species", "font-style")).toBe("italic");
    expect(declared(head, ".name-own", "overflow-wrap")).toBe("anywhere");
    expect(
      declared(readSheet("../ui/Tournament.css"), ".tournament-side figcaption", "font-style"),
    ).not.toBe("italic");
  });
});
