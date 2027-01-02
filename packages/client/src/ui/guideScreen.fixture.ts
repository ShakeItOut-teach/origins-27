import { vi } from "vitest";

export class FakeElement {
  readonly marks = new Map<string, string>();
  clicks = 0;
  constructor(
    readonly names: readonly string[] = [],
    readonly parent: FakeElement | null = null,
  ) {}
  closest(selector: string): FakeElement | null {
    const wanted = selector.split(", ");
    const isHere = this.names.some((name) => wanted.includes(name));
    return isHere ? this : (this.parent?.closest(selector) ?? null);
  }
  contains(other: unknown): boolean {
    if (other === this) return true;
    return other instanceof FakeElement && other.parent !== null && this.contains(other.parent);
  }
  getClientRects(): readonly object[] {
    return [{}];
  }
  getBoundingClientRect() {
    return { top: 200, bottom: 250, left: 20, right: 120, width: 100, height: 50 };
  }
  matches(): boolean {
    return false;
  }
  querySelector(): null {
    return null;
  }
  setAttribute(name: string, value: string): void {
    this.marks.set(name, value);
  }
  removeAttribute(name: string): void {
    this.marks.delete(name);
  }
  focus(): void {
    this.marks.set("focus", "");
  }
  click(): void {
    this.clicks += 1;
  }
}

export interface Pressed {
  readonly target: FakeElement;
  readonly key?: string;
  readonly preventDefault: () => void;
  readonly stopImmediatePropagation: () => void;
}

export function guideScreen() {
  const shown = new Map<string, readonly FakeElement[]>();
  const heard = new Map<string, Set<(event: Pressed) => void>>();
  vi.stubGlobal("Element", FakeElement);
  vi.stubGlobal("HTMLElement", FakeElement);
  vi.stubGlobal("getComputedStyle", () => ({ position: "static" }));
  vi.stubGlobal("document", {
    querySelector: (selector: string) => shown.get(selector)?.[0] ?? null,
    querySelectorAll: (selector: string) => shown.get(selector) ?? [],
  });
  vi.stubGlobal("window", {
    innerHeight: 740,
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    addEventListener: (type: string, listener: (event: Pressed) => void) => {
      heard.set(type, (heard.get(type) ?? new Set()).add(listener));
    },
    removeEventListener: (type: string, listener: (event: Pressed) => void) => {
      heard.get(type)?.delete(listener);
    },
  });
  const isRefused = (type: string, target: FakeElement, key?: string): boolean => {
    let refused = false;
    const event: Pressed = {
      ...{ target, clientX: 0, clientY: 0 },
      ...(key === undefined ? {} : { key }),
      preventDefault: () => {
        refused = true;
      },
      stopImmediatePropagation: () => undefined,
    };
    for (const listener of heard.get(type) ?? []) listener(event);
    return refused;
  };
  return { shown, isRefused };
}
