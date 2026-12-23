import type * as React from "react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MenuEntry } from "../game/nucleusMenu";
import { NucleusMenu } from "./NucleusMenu";
import type { PopItem } from "./PopMenu";

// Le menu appelé comme une fonction : ses crochets ne font rien, on lit l'arbre qu'il rend.
vi.mock("react", async (original) => ({
  ...(await original<typeof React>()),
  useRef: () => ({ current: null }),
  useState: (first: unknown) => [first, () => undefined],
  useEffect: () => undefined,
  useLayoutEffect: () => undefined,
}));
vi.mock("../game/closeAway", () => ({ useCloseAway: () => undefined }));

type Item = Pick<PopItem, "testId" | "kind" | "onClick">;

const MODAL = '[aria-modal="true"]';

/** Un bouton de la page, qu'on sait focaliser. */
class Focusable {
  focused = 0;
  focus(): void {
    this.focused += 1;
  }
}

function items(anchor: Focusable, onChoose: (entry: MenuEntry) => void): Item[] {
  const menu = NucleusMenu({
    lang: "fr",
    entries: ["table", "colors", "stain", "reset"],
    anchor: anchor as unknown as HTMLElement,
    onChoose,
    onClose: () => undefined,
  }) as ReactElement<{ items: readonly PopItem[] }>;
  // Le menu commun (PopMenu) reçoit ses entrées toutes rendues : on lit ce qu'il en fera.
  return [...menu.props.items];
}

const click = (list: Item[], id: string): void => {
  list.find((item) => item.testId === id)?.onClick();
};

describe("le menu du noyau", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("ses entrées sont des boutons discrets de la charte (G-10)", () => {
    for (const item of items(new Focusable(), () => undefined)) {
      expect(item.kind).toBe("quiet");
    }
  });

  it("une entrée choisie rend le focus : au noyau qui l'a ouvert, ou à celui de la vue ouverte (F-11)", () => {
    const table = new Focusable();
    const asked: string[] = [];
    vi.stubGlobal("HTMLElement", Focusable);
    vi.stubGlobal("requestAnimationFrame", (run: () => void) => {
      run();
      return 0;
    });
    vi.stubGlobal("document", {
      querySelector: (selector: string) => {
        if (selector === MODAL) return null;
        asked.push(selector);
        return table;
      },
    });
    const anchor = new Focusable();
    const chosen: MenuEntry[] = [];
    const list = items(anchor, (entry) => chosen.push(entry));
    click(list, "nucleus-menu-reset");
    expect(chosen).toEqual(["reset"]);
    expect(anchor.focused).toBe(1);
    click(list, "nucleus-menu-table");
    expect(chosen).toEqual(["reset", "table"]);
    expect(asked).toEqual(['[data-testid="table-nucleus"]']);
    expect(table.focused).toBe(1);
    expect(anchor.focused).toBe(1);
  });

  it("un réglage ouvert : le menu laisse le focus à sa fiche, qui le pose sur sa croix (F-12, ui/Dialog.tsx)", () => {
    const asked: string[] = [];
    const frames: (() => void)[] = [];
    vi.stubGlobal("HTMLElement", Focusable);
    vi.stubGlobal("requestAnimationFrame", (run: () => void) => frames.push(run));
    vi.stubGlobal("document", {
      querySelector: (selector: string) => {
        asked.push(selector);
        return null;
      },
    });
    const anchor = new Focusable();
    const list = items(anchor, () => undefined);
    click(list, "nucleus-menu-colors");
    click(list, "nucleus-menu-stain");
    for (const frame of frames) frame();
    // Ni le noyau qui laisserait la fiche derrière lui, ni une croix cherchée à la main.
    expect(frames).toEqual([]);
    expect(asked).toEqual([]);
    expect(anchor.focused).toBe(0);
  });

  it("le tableau chargé à la demande : le focus attend qu'il soit posé", () => {
    const table = new Focusable();
    let posed = false;
    const frames: (() => void)[] = [];
    vi.stubGlobal("HTMLElement", Focusable);
    vi.stubGlobal("requestAnimationFrame", (run: () => void) => frames.push(run));
    vi.stubGlobal("document", {
      querySelector: (selector: string) => (posed && selector !== MODAL ? table : null),
    });
    click(
      items(new Focusable(), () => undefined),
      "nucleus-menu-table",
    );
    frames.shift()?.();
    expect(table.focused).toBe(0);
    posed = true;
    frames.shift()?.();
    expect(table.focused).toBe(1);
  });
});
