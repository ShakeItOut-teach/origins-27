import { afterEach, describe, expect, it, vi } from "vitest";
import { startBackKey } from "./backKey";
import {
  FOCUSABLE,
  dialogKey,
  firstFocus,
  holdDialog,
  keepFocus,
  tabTarget,
  watchFocus,
} from "./dialogFocus";
import type { DialogHold } from "./dialogFocus";

describe("le premier élément qui reçoit le focus d'un dialogue", () => {
  it("l'élément que l'appelant désigne passe avant tout", () => {
    expect(firstFocus("choisir", ["fermer", "choisir"], "dialogue")).toBe("choisir");
  });

  it("sinon, le premier élément focalisable", () => {
    expect(firstFocus(null, ["fermer", "choisir"], "dialogue")).toBe("fermer");
  });

  it("sinon, le dialogue lui-même", () => {
    expect(firstFocus(null, [], "dialogue")).toBe("dialogue");
  });
});

describe("où va Tab dans un dialogue", () => {
  it("depuis le dernier élément, Tab revient au premier", () => {
    expect(tabTarget(2, 3, false)).toBe(0);
  });

  it("depuis le premier élément, Maj+Tab va au dernier", () => {
    expect(tabTarget(0, 3, true)).toBe(2);
  });

  it("au milieu, le navigateur fait son travail", () => {
    expect(tabTarget(1, 3, false)).toBeNull();
    expect(tabTarget(1, 3, true)).toBeNull();
    expect(tabTarget(0, 3, false)).toBeNull();
    expect(tabTarget(2, 3, true)).toBeNull();
  });

  it("depuis le dialogue lui-même, Tab va au premier, Maj+Tab au dernier", () => {
    expect(tabTarget(-1, 3, false)).toBe(0);
    expect(tabTarget(-1, 3, true)).toBe(2);
  });

  it("un seul élément : le focus y reste, dans les deux sens", () => {
    expect(tabTarget(0, 1, false)).toBe(0);
    expect(tabTarget(0, 1, true)).toBe(0);
  });

  it("aucun élément : le focus reste sur le dialogue", () => {
    expect(tabTarget(-1, 0, false)).toBe(-1);
    expect(tabTarget(-1, 0, true)).toBe(-1);
  });
});

describe("ce que fait une touche dans un dialogue", () => {
  it("Échap ferme ce qui se ferme", () => {
    expect(dialogKey("Escape", true)).toBe("close");
  });

  it("Échap ne ferme pas un dialogue où le joueur doit choisir", () => {
    expect(dialogKey("Escape", false)).toBeNull();
  });

  it("Tab tourne dans le dialogue, qu'il se ferme ou non", () => {
    expect(dialogKey("Tab", true)).toBe("tab");
    expect(dialogKey("Tab", false)).toBe("tab");
  });

  it("les autres touches ne le concernent pas", () => {
    expect(dialogKey("Enter", true)).toBeNull();
    expect(dialogKey("a", false)).toBeNull();
  });
});

describe("ce qui peut recevoir le focus", () => {
  it("écarte ce qui est éteint ou retiré du parcours au clavier", () => {
    expect(FOCUSABLE).toContain("button:not([disabled])");
    expect(FOCUSABLE).toContain(':not([tabindex="-1"])');
  });

  it("compte le titre d'un pli : sans lui, Tab repartait du premier et sautait la suite", () => {
    expect(FOCUSABLE.split(", ")).toContain('summary:not([tabindex="-1"])');
  });
});

/** Une page factice : l'élément qui a le focus, et les écouteurs posés sur elle. */
class FakePage {
  activeElement: FakeElement | null = null;
  body: FakeElement | null = null;
  acts: FakeElement | null = null;
  querySelector(): FakeElement | null {
    return this.acts;
  }
  readonly listeners = new Map<string, Set<(event: Event) => void>>();
  addEventListener(type: string, listener: (event: Event) => void): void {
    const set = this.listeners.get(type) ?? new Set();
    set.add(listener);
    this.listeners.set(type, set);
  }
  removeEventListener(type: string, listener: (event: Event) => void): void {
    this.listeners.get(type)?.delete(listener);
  }
  count(type: string): number {
    return this.listeners.get(type)?.size ?? 0;
  }
  fire(type: string, event: Readonly<Record<string, unknown>>): void {
    for (const listener of this.listeners.get(type) ?? []) listener(event as unknown as Event);
  }
}

let made = 0;

/** Un élément factice : focalisable ou non, ses enfants, ses écouteurs. */
class FakeElement extends FakePage {
  isConnected = true;
  off = false;
  readonly order = made++;
  hidden = false;
  visibility = "visible";
  parent: FakeElement | null = null;
  constructor(
    readonly page: FakePage,
    readonly focusable: boolean,
    readonly children: readonly FakeElement[] = [],
  ) {
    super();
    for (const child of children) child.parent = this;
  }
  closest(): FakeElement | null {
    return this.hidden ? this : (this.parent?.closest() ?? null);
  }
  calm: boolean | undefined;
  focus(options?: FocusOptions): void {
    this.page.activeElement = this;
    this.calm = options?.preventScroll;
  }
  matches(): boolean {
    return this.off;
  }
  contains(node: unknown): boolean {
    return node === this || this.children.some((child) => child.contains(node));
  }
  compareDocumentPosition(other: FakeElement): number {
    if (this.contains(other)) return 20;
    if (other.contains(this)) return 10;
    return other.order < this.order ? 2 : 4;
  }
  querySelectorAll(): FakeElement[] {
    return this.children.flatMap((child) => [
      ...(child.focusable ? [child] : []),
      ...child.querySelectorAll(),
    ]);
  }
}

/** Une touche, et ce qu'elle a fait de l'évènement. */
function key(name: string, shiftKey = false, more: { repeat?: boolean; target?: unknown } = {}) {
  const seen = { stopped: false, prevented: false };
  const event = {
    key: name,
    shiftKey,
    repeat: false,
    target: null,
    ...more,
    stopPropagation: () => {
      seen.stopped = true;
    },
    preventDefault: () => {
      seen.prevented = true;
    },
  };
  return { event, seen };
}

/**
 * La fiche des couleurs de la lame (ADR 0152, décision 16) : un dialogue non modal, qui laisse
 * libre la lame. Le focus est gardé dans la lame et la fiche (F-12) ; Échap la ferme depuis l'une
 * ou l'autre ; un toucher ailleurs la ferme d'abord (G-18).
 */
describe("un dialogue qui laisse la lame libre (F-12)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function open(more: Partial<DialogHold> = {}) {
    vi.stubGlobal("Node", FakePage);
    vi.stubGlobal("HTMLElement", FakeElement);
    vi.stubGlobal("getComputedStyle", ({ visibility }: FakeElement) => ({ visibility }));
    const page = new FakePage();
    const organite = new FakeElement(page, true);
    const noyau = new FakeElement(page, true);
    const around = new FakeElement(page, false, [organite, noyau]);
    const croix = new FakeElement(page, true);
    const pigment = new FakeElement(page, true);
    const panel = new FakeElement(page, false, [croix, pigment]);
    const ailleurs = new FakeElement(page, true);
    const menu = new FakeElement(page, true);
    menu.focus();
    let closed = 0;
    const release = holdDialog({
      panel: panel as unknown as HTMLElement,
      around: around as unknown as HTMLElement,
      modal: false,
      designated: null,
      closer: () => () => {
        closed += 1;
      },
      returnTo: () => null,
      page: page as unknown as Document,
      ...more,
    });
    return {
      page,
      around,
      panel,
      organite,
      noyau,
      croix,
      pigment,
      ailleurs,
      menu,
      release,
      closed: () => closed,
    };
  }

  it("le retour du téléphone la ferme comme Échap, sauf si le joueur doit choisir (ADR 0269)", () => {
    const heard = new Map<string, (event: object) => void>();
    const states: unknown[] = [null];
    startBackKey(
      {
        history: {
          scrollRestoration: "auto",
          get state() {
            return states.at(-1);
          },
          pushState: (state: unknown) => states.push(state),
          replaceState: vi.fn(),
          go: vi.fn(),
        },
        location: { href: "https://jeu.test/" },
        addEventListener: (type, listener) => heard.set(type, listener),
      },
      { step: vi.fn(), canQuit: true },
    );
    const back = (): void => {
      heard.get("click")?.({});
      states.pop();
      heard.get("popstate")?.({});
    };
    const sheet = open();
    back();
    expect(sheet.closed()).toBe(1);
    const must = open({ closer: () => undefined });
    back();
    expect(sheet.closed()).toBe(1);
    must.release();
    sheet.release();
  });

  it("garder Entrée enfoncée n'actionne aucun bouton d'un dialogue", () => {
    class FakeButton extends FakeElement {}
    vi.stubGlobal("HTMLButtonElement", FakeButton);
    const { panel, closed } = open();
    const pressed = (name: string, repeat: boolean, target: unknown): boolean => {
      const { event, seen } = key(name, false, { repeat, target });
      panel.fire("keydown", event);
      return seen.prevented;
    };
    const button = new FakeButton(new FakePage(), true);
    expect(pressed("Enter", true, button)).toBe(true);
    expect(pressed("Enter", false, button)).toBe(false);
    expect(pressed("Enter", true, new FakeElement(new FakePage(), true))).toBe(false);
    expect(pressed("ArrowDown", true, button)).toBe(false);
    expect(closed()).toBe(0);
  });

  it("à l'ouverture, le focus va à la croix, premier élément de la fiche", () => {
    const { page, croix } = open();
    expect(page.activeElement === croix).toBe(true);
  });

  it("Tab tourne de la fiche à la lame, et Maj+Tab de la lame à la fiche", () => {
    const { page, panel, around, organite, pigment } = open();
    pigment.focus();
    const forward = key("Tab");
    panel.fire("keydown", forward.event);
    expect(page.activeElement === organite).toBe(true);
    expect(forward.seen.prevented).toBe(true);
    const back = key("Tab", true);
    around.fire("keydown", back.event);
    expect(page.activeElement === pigment).toBe(true);
  });

  it("depuis un élément de la fiche retiré du parcours, Tab laisse le navigateur aller au suivant", () => {
    const { page } = open();
    const croix = new FakeElement(page, true);
    const champ = new FakeElement(page, true);
    const barre = new FakeElement(page, false, [champ]);
    const fin = new FakeElement(page, false);
    const panel = new FakeElement(page, false, [croix, barre, fin]);
    open({
      panel: panel as unknown as HTMLElement,
      page: page as unknown as Document,
      around: null,
    });
    for (const backwards of [false, true]) {
      barre.focus();
      const pressed = key("Tab", backwards);
      panel.fire("keydown", pressed.event);
      expect(pressed.seen.prevented).toBe(false);
      expect(page.activeElement === barre).toBe(true);
    }
    fin.focus();
    const last = key("Tab");
    panel.fire("keydown", last.event);
    expect(last.seen.prevented).toBe(true);
    expect(page.activeElement === croix).toBe(true);
  });

  it("ce qui est caché ne compte pas : Tab et Maj+Tab tournent entre les boutons visibles (F-12)", () => {
    const { page } = open();
    const croix = new FakeElement(page, true);
    const visible = new FakeElement(page, true);
    const caché = new FakeElement(page, false, [new FakeElement(page, true)]);
    caché.hidden = true;
    const panel = new FakeElement(page, false, [croix, visible, caché]);
    open({
      panel: panel as unknown as HTMLElement,
      page: page as unknown as Document,
      around: null,
    });
    visible.focus();
    const forward = key("Tab");
    panel.fire("keydown", forward.event);
    expect(page.activeElement === croix).toBe(true);
    const back = key("Tab", true);
    panel.fire("keydown", back.event);
    expect(page.activeElement === visible).toBe(true);
    expect([forward.seen.prevented, back.seen.prevented]).toEqual([true, true]);
  });

  function full() {
    const { page } = open();
    const aide = new FakeElement(page, true);
    const niveau = new FakeElement(page, true);
    const naître = new FakeElement(page, true);
    aide.visibility = "hidden";
    const panel = new FakeElement(page, false, [aide, niveau, naître]);
    let closed = 0;
    const release = open({
      ...{ modal: true, around: null, page: page as unknown as Document },
      panel: panel as unknown as HTMLElement,
      closer: () => () => {
        closed += 1;
      },
    }).release;
    const tab = (on: FakePage, backwards = false): boolean => {
      const pressed = key("Tab", backwards, { target: page.activeElement });
      on.fire("keydown", pressed.event);
      return pressed.seen.prevented;
    };
    return { page, panel, niveau, naître, release, tab, closed: () => closed };
  }

  it("un bouton en visibility hidden ne compte pas : ni à l'ouverture, ni pour Tab (F-12)", () => {
    const { page, panel, niveau, naître, tab } = full();
    expect(page.activeElement === niveau).toBe(true);
    naître.focus();
    expect(tab(panel)).toBe(true);
    expect(page.activeElement === niveau).toBe(true);
    expect(tab(panel, true)).toBe(true);
    expect(page.activeElement === naître).toBe(true);
  });

  it("Tab va de la fiche au bouton du guide, puis revient (F-11, ADR 0279)", () => {
    const { page, panel, niveau, naître, tab, closed, release } = full();
    const partir = new FakeElement(page, true);
    page.acts = new FakeElement(page, false, [partir]);
    naître.focus();
    expect(tab(panel)).toBe(true);
    expect(page.activeElement === partir).toBe(true);
    expect(tab(page)).toBe(true);
    expect(page.activeElement === niveau).toBe(true);
    expect(tab(panel, true)).toBe(true);
    expect(page.activeElement === partir).toBe(true);
    expect(tab(page, true)).toBe(true);
    expect(page.activeElement === naître).toBe(true);
    page.fire("keydown", key("Escape", false, { target: naître }).event);
    expect(closed()).toBe(0);
    page.fire("keydown", key("Escape", false, { target: partir }).event);
    expect(closed()).toBe(1);
    const inner = full();
    page.fire("keydown", key("Escape", false, { target: partir }).event);
    expect(closed()).toBe(1);
    inner.release();
    release();
    expect(page.count("keydown")).toBe(1);
  });

  it("Échap la ferme depuis la lame comme depuis la fiche", () => {
    const opened = open();
    const fromSlide = key("Escape");
    opened.around.fire("keydown", fromSlide.event);
    expect(opened.closed()).toBe(1);
    expect(fromSlide.seen.stopped).toBe(true);
    opened.panel.fire("keydown", key("Escape").event);
    expect(opened.closed()).toBe(2);
  });

  it("un toucher hors de la lame et de la fiche la ferme d'abord ; sur l'une ou l'autre, non", () => {
    const opened = open();
    opened.page.fire("pointerdown", { target: opened.organite });
    opened.page.fire("pointerdown", { target: opened.pigment });
    expect(opened.closed()).toBe(0);
    opened.page.fire("pointerdown", { target: opened.ailleurs });
    expect(opened.closed()).toBe(1);
  });

  it("l'élément qui avait le focus disparaît : la fiche le reprend, et Échap la ferme (F-12)", () => {
    const opened = open({ modal: true, around: null });
    const { page, panel, pigment } = opened;
    const keep = (): void => {
      keepFocus(panel as unknown as HTMLElement, page as unknown as Document);
    };
    pigment.focus();
    keep();
    expect(page.activeElement === pigment).toBe(true);
    page.body = new FakeElement(page, false);
    for (const lost of [page.body, null]) {
      page.activeElement = lost;
      keep();
      expect(page.activeElement === panel).toBe(true);
    }
    page.activeElement?.fire("keydown", key("Escape").event);
    expect(opened.closed()).toBe(1);
  });

  function watched() {
    let look: () => void = () => undefined;
    const asked: unknown[] = [];
    let stopped = 0;
    vi.stubGlobal(
      "MutationObserver",
      class {
        constructor(tell: () => void) {
          look = tell;
        }
        observe = (...how: unknown[]): void => {
          asked.push(how);
        };
        disconnect = (): void => {
          stopped += 1;
        };
      },
    );
    const opened = open();
    opened.page.body = new FakeElement(opened.page, false);
    const stop = watchFocus(
      opened.panel as unknown as HTMLElement,
      opened.page as unknown as Document,
    );
    return {
      ...opened,
      asked,
      stop,
      stopped: () => stopped,
      redraw: () => {
        look();
      },
    };
  }

  it("un enfant se redessine seul et l'élément qui avait le focus disparaît : la fiche le reprend, et Échap la ferme (F-12)", () => {
    const { page, panel, asked, redraw, closed } = watched();
    expect(asked).toEqual([
      [panel, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled"] }],
    ]);
    page.activeElement = page.body;
    redraw();
    expect(page.activeElement === panel).toBe(true);
    page.activeElement?.fire("keydown", key("Escape").event);
    expect(closed()).toBe(1);
  });

  it("le bouton touché s'éteint pendant l'envoi : la fiche reprend le focus, et Échap la ferme (F-12)", () => {
    const { page, panel, pigment, redraw } = watched();
    pigment.focus();
    redraw();
    expect(page.activeElement === pigment).toBe(true);
    pigment.off = true;
    redraw();
    expect(page.activeElement === panel).toBe(true);
  });

  it("la fiche ne reprend rien à un élément d'ailleurs, allumé ou éteint", () => {
    const { page, ailleurs, redraw } = watched();
    ailleurs.focus();
    redraw();
    expect(page.activeElement === ailleurs).toBe(true);
    ailleurs.off = true;
    redraw();
    expect(page.activeElement === ailleurs).toBe(true);
  });

  it("fermée, la fiche ne surveille plus son contenu (F-16)", () => {
    const { stop, stopped } = watched();
    expect(stopped()).toBe(0);
    stop();
    expect(stopped()).toBe(1);
  });

  it("modal, il n'écoute pas les touchers de la page : son voile s'en charge", () => {
    const { page } = open({ modal: true, around: null });
    expect(page.count("pointerdown")).toBe(0);
  });

  it("fermé, il retire chaque écouteur, de la lame, de la fiche et de la page", () => {
    const { page, around, panel, release } = open();
    expect(around.count("keydown")).toBe(1);
    expect(page.count("pointerdown")).toBe(1);
    release();
    expect(around.count("keydown")).toBe(0);
    expect(panel.count("keydown")).toBe(0);
    expect(page.count("pointerdown")).toBe(0);
  });

  it("rendu à l'élément désigné sans défiler ; à celui qui l'avait, comme avant (ADR 0177)", () => {
    const page = open();
    open({ returnTo: () => page.noyau as unknown as HTMLElement }).release();
    expect(page.noyau.calm).toBe(true);
    const plain = open();
    plain.release();
    expect(plain.menu.calm).toBe(false);
  });

  it("fermé, il rend le focus à l'élément désigné (le noyau), sinon à celui qui l'avait", () => {
    const withTarget = open();
    const released = open({ returnTo: () => withTarget.noyau as unknown as HTMLElement });
    released.release();
    expect(withTarget.page.activeElement === withTarget.noyau).toBe(true);
    const plain = open();
    plain.release();
    expect(plain.page.activeElement === plain.menu).toBe(true);
    // Ce qui n'est plus dans la page ne reçoit rien.
    const gone = open();
    gone.menu.isConnected = false;
    gone.croix.focus();
    gone.release();
    expect(gone.page.activeElement === gone.croix).toBe(true);
  });
});
