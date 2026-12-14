import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FrameClock,
  RIPPLES_MAX,
  onReducedMotionChange,
  reducedMotion,
  runFrame,
  sameShown,
  touchRipples,
} from "./motion";

/** Les sources du jeu telles qu'elles sont écrites (le client n'a pas les types de Node). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
        readdirSync: (path: URL, options: { recursive: true }) => string[];
      };
    };
  }
).process.getBuiltinModule("node:fs");
const src = new URL("../", import.meta.url);

/** Une image de la boucle : qu'a-t-on redessiné, et repeint ? */
function step(
  clock: FrameClock,
  frame: { now: number; still: boolean; inputs: unknown; width?: number; height?: number },
) {
  const drawn: number[] = [];
  let presented = 0;
  runFrame(
    clock,
    { width: 300, height: 300, ...frame },
    (time) => drawn.push(time),
    () => {
      presented += 1;
    },
  );
  return { drawn, presented };
}

describe("réduire les animations : une planche PixiJS immobile (charte G-53)", () => {
  const scene = { day: 1, places: [{ x: 0.2, y: 0.4 }] };

  it("vivante : chaque image est dessinée et repeinte, à l'heure qu'il est", () => {
    const clock = new FrameClock();
    expect(step(clock, { now: 1000, still: false, inputs: scene })).toEqual({
      drawn: [1000],
      presented: 1,
    });
    expect(step(clock, { now: 1016, still: false, inputs: scene })).toEqual({
      drawn: [1016],
      presented: 1,
    });
  });

  it("figée : un seul dessin, puis ni dessin ni repeinte tant que rien ne change", () => {
    const clock = new FrameClock();
    expect(step(clock, { now: 1000, still: true, inputs: scene })).toEqual({
      drawn: [1000],
      presented: 1,
    });
    expect(step(clock, { now: 5000, still: true, inputs: scene })).toEqual({
      drawn: [],
      presented: 0,
    });
  });

  it("figée : une scène neuve mais pareille ne redessine pas", () => {
    const clock = new FrameClock();
    step(clock, { now: 1000, still: true, inputs: scene });
    const copy = { day: 1, places: [{ x: 0.2, y: 0.4 }] };
    expect(step(clock, { now: 1250, still: true, inputs: copy })).toEqual({
      drawn: [],
      presented: 0,
    });
  });

  it("figée : le contenu ou la taille changent, on redessine, toujours à l'heure figée", () => {
    const clock = new FrameClock();
    step(clock, { now: 1000, still: true, inputs: scene });
    const moved = { day: 1, places: [{ x: 0.2, y: 0.5 }] };
    expect(step(clock, { now: 9000, still: true, inputs: moved }).drawn).toEqual([1000]);
    expect(step(clock, { now: 9500, still: true, inputs: moved, width: 320 }).drawn).toEqual([
      1000,
    ]);
  });

  it("figée : une planche remontrée se redessine une fois", () => {
    const clock = new FrameClock();
    step(clock, { now: 1000, still: true, inputs: scene });
    expect(clock.visible(false)).toBe(false);
    expect(clock.visible(true)).toBe(true);
    expect(step(clock, { now: 2000, still: true, inputs: scene }).drawn).toEqual([1000]);
    expect(step(clock, { now: 3000, still: true, inputs: scene }).drawn).toEqual([]);
  });

  it("figée : un contexte graphique rendu se redessine une fois", () => {
    const clock = new FrameClock();
    step(clock, { now: 1000, still: true, inputs: scene });
    clock.invalidate();
    expect(step(clock, { now: 2000, still: true, inputs: scene }).drawn).toEqual([1000]);
    expect(step(clock, { now: 3000, still: true, inputs: scene }).drawn).toEqual([]);
  });

  it("le réglage change en cours de partie : la planche se fige à cet instant, puis repart", () => {
    const clock = new FrameClock();
    step(clock, { now: 1000, still: false, inputs: scene });
    expect(step(clock, { now: 2000, still: true, inputs: scene }).drawn).toEqual([2000]);
    expect(step(clock, { now: 2500, still: true, inputs: scene }).drawn).toEqual([]);
    expect(step(clock, { now: 3000, still: false, inputs: scene }).drawn).toEqual([3000]);
  });

  it("deux scènes se comparent par leur contenu", () => {
    expect(sameShown({ a: [1, { b: "x" }] }, { a: [1, { b: "x" }] })).toBe(true);
    expect(sameShown({ a: [1, { b: "x" }] }, { a: [1, { b: "y" }] })).toBe(false);
    expect(sameShown({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(sameShown([1, 2], [1, 2, 3])).toBe(false);
    expect(sameShown(null, {})).toBe(false);
    expect(sameShown(Number.NaN, Number.NaN)).toBe(true);
  });
});

describe("les ronds d'un toucher dans l'eau", () => {
  it("vivante : chaque toucher en laisse un, au plus RIPPLES_MAX à la fois", () => {
    let ripples: number[] = [];
    for (let tap = 1; tap <= RIPPLES_MAX + 5; tap += 1) ripples = touchRipples(ripples, tap, false);
    expect(ripples).toHaveLength(RIPPLES_MAX);
    expect(ripples.at(-1)).toBe(RIPPLES_MAX + 5);
  });

  it("figée : un toucher ne laisse aucun rond, et vide ceux d'avant", () => {
    let ripples: number[] = [];
    for (let tap = 1; tap <= 50; tap += 1) ripples = touchRipples(ripples, tap, true);
    expect(ripples).toEqual([]);
    expect(touchRipples([1, 2], 3, true)).toEqual([]);
  });
});

describe("le réglage du système, lu à un seul endroit", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** Un `matchMedia` de navigateur, réduit à ce que lit le jeu. */
  function fakeMedia(matches: boolean) {
    const listeners = new Set<(event: { matches: boolean }) => void>();
    const list = {
      matches,
      addEventListener: (_: string, listener: (event: { matches: boolean }) => void) => {
        listeners.add(listener);
      },
      removeEventListener: (_: string, listener: (event: { matches: boolean }) => void) => {
        listeners.delete(listener);
      },
    };
    vi.stubGlobal("matchMedia", (query: string) => {
      expect(query).toBe("(prefers-reduced-motion: reduce)");
      return list;
    });
    return {
      listeners,
      change: (value: boolean) => {
        for (const listener of listeners) listener({ matches: value });
      },
    };
  }

  it("sans matchMedia : pas de réduction, et l'écoute ne fait rien", () => {
    vi.stubGlobal("matchMedia", undefined);
    expect(reducedMotion()).toBe(false);
    const stop = onReducedMotionChange(() => undefined);
    expect(() => {
      stop();
    }).not.toThrow();
  });

  it("le réglage actif se lit", () => {
    fakeMedia(true);
    expect(reducedMotion()).toBe(true);
  });

  it("un changement en cours de partie est annoncé, et l'écoute s'arrête", () => {
    const media = fakeMedia(false);
    const heard: boolean[] = [];
    const stop = onReducedMotionChange((reduced) => heard.push(reduced));
    media.change(true);
    media.change(false);
    stop();
    media.change(true);
    expect(heard).toEqual([true, false]);
    expect(media.listeners.size).toBe(0);
  });
});

describe("le réglage « réduire les animations » se lit à un seul endroit (charte G-53)", () => {
  it("aucun fichier du client, hors game/motion.ts, ne lit prefers-reduced-motion", () => {
    const found = disk
      .readdirSync(src, { recursive: true })
      .map((file) => file.replaceAll("\\", "/"))
      .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
      .filter((file) =>
        disk.readFileSync(new URL(file, src), "utf8").includes("prefers-reduced-motion"),
      );
    expect(found).toEqual(["game/motion.ts"]);
  });

  it("les feuilles de style : un bloc coupe toute animation et toute transition", () => {
    const sheet = disk.readFileSync(new URL("theme/app.css", src), "utf8");
    const block =
      /@media \(prefers-reduced-motion: reduce\) \{\s*\*,\s*\*::before,\s*\*::after \{([^}]*)\}/.exec(
        sheet,
      );
    expect(block?.[1]).toMatch(/animation: none !important;/);
    expect(block?.[1]).toMatch(/transition: none !important;/);
  });
});
