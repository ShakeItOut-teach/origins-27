import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { revealFor } from "../ui/reveals.fixture";
import { noteGesture } from "./gestures";
import type { CapsulePace } from "./capsuleSteps";
import type { Reveal } from "./heroReveal";
import { mountLive } from "./liveHooks.fixture";
import type { Live } from "./liveHooks.fixture";
import { onCueAsked } from "./soundAsk";
import type { Cue } from "./soundCues";
import { readTokens } from "./tokenSheet.fixture";
import { cueMs, showMs, useCapsuleRun } from "./useCapsuleRun";
import type { CapsuleRun } from "./useCapsuleRun";

vi.mock("react", async (original) => {
  const real = await original<Record<string, unknown>>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks(real) };
});
vi.mock("./gestures", () => ({ noteGesture: vi.fn() }));
vi.mock("./tokens", () => ({ tokenMs: (name: string) => readTokens().seconds(name) * 1000 }));

const MYTHIC = revealFor("mythic", "new");
const ESSENCES = revealFor("rare", "cells");
const DOUBLE = revealFor("rare", "double");
const SHAKE = readTokens().seconds("--dur-chest-shake") * 1000;
const READ = readTokens().seconds("--dur-read") * 1000;
const onEnd = vi.fn();

let heard: Cue[] = [];
let deaf: () => void = () => undefined;
let held: Live<readonly Reveal[]> | null = null;
let still = false;
let tellStill: () => void = () => undefined;

function open(
  reveals: readonly Reveal[],
  pace?: CapsulePace,
): {
  readonly run: () => CapsuleRun;
  readonly pass: (ms: number) => void;
  readonly close: () => void;
} {
  const live = mountLive((given: readonly Reveal[]) => useCapsuleRun(given, onEnd, pace), reveals);
  held = live;
  const run = () => live.tree() as CapsuleRun;
  return {
    run,
    pass: (ms) => {
      vi.advanceTimersByTime(ms);
      run();
    },
    close: live.unmount,
  };
}

function opened(reveals: readonly Reveal[]) {
  const scene = open(reveals);
  scene.run().touch();
  scene.run();
  scene.pass(SHAKE);
  expect(scene.run().steps.moment).toBe("open");
  return scene;
}

const gestures = () => vi.mocked(noteGesture).mock.calls.map(([gesture]) => gesture);

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", { setTimeout, clearTimeout });
  still = false;
  vi.stubGlobal("matchMedia", () => ({
    get matches() {
      return still;
    },
    addEventListener: (_: string, tell: (event: { matches: boolean }) => void) => {
      tellStill = () => {
        tell({ matches: still });
      };
    },
    removeEventListener: () => undefined,
  }));
  vi.mocked(noteGesture).mockClear();
  onEnd.mockClear();
  heard = [];
  deaf = onCueAsked((cue) => heard.push(cue));
});
afterEach(() => {
  held?.unmount();
  held = null;
  deaf();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("les minuteries d'une ouverture (ADR 0166)", () => {
  it("à la suite, les capsules s'ouvrent seules jusqu'au bilan", () => {
    const { run, pass } = opened([ESSENCES, ESSENCES, DOUBLE]);
    run().chain();
    run();
    const seen = new Set<number>();
    for (let turn = 0; turn < 200 && !run().steps.done; turn++) {
      if (run().steps.moment === "open") seen.add(run().steps.index);
      pass(100);
    }
    expect([...seen]).toEqual([1, 2]);
    expect(run().steps.done).toBe(true);
  });

  it("la fête finie, la scène se pose seule", () => {
    const { run, pass } = opened([MYTHIC]);
    pass(showMs(MYTHIC) - 1);
    expect(run().calm).toBe(false);
    pass(1);
    expect(run().calm).toBe(true);
  });
});

describe("pendant le guide, les coffres s'ouvrent par lot (ADR 0289)", () => {
  const TEN = [MYTHIC, ...Array.from({ length: 9 }, () => ESSENCES)];

  it("le premier s'ouvre en grand et attend ; « Ouvrir les autres » mène droit au bilan", () => {
    const { run, pass } = open(TEN, "first");
    expect(run().steps.moment).toBe("closed");
    run().touch();
    run();
    pass(SHAKE);
    pass(20_000);
    expect(run().steps).toMatchObject({ index: 0, moment: "open", done: false });
    run().chain();
    expect(run().steps.done).toBe(true);
    run();
    expect(gestures()).toEqual(expect.arrayContaining(["heroChain", "heroSummary"]));
  });

  it("un par un reste possible : « suivant » montre le coffre d'après", () => {
    const { run, pass } = open(TEN, "first");
    run().touch();
    run();
    pass(SHAKE);
    run().next();
    expect(run().steps).toMatchObject({ index: 1, moment: "shaking", done: false });
  });

  it("le lot suivant s'ouvre d'un coup : il vibre, puis son bilan, sans un toucher", () => {
    const { run, pass } = open(TEN, "all");
    expect(run().steps).toMatchObject({ moment: "shaking", done: false });
    pass(SHAKE);
    expect(run().steps.done).toBe(true);
    run().end();
    expect(onEnd).not.toHaveBeenCalled();
    pass(READ);
    run().end();
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("un coffre seul s'ouvre en grand, même au lot suivant", () => {
    expect(open([ESSENCES], "all").run().steps.moment).toBe("closed");
  });
});

describe("rien ne se ferme avant d'avoir pu être lu (ADR 0185)", () => {
  const twice = (act: () => void) => {
    act();
    act();
  };

  it("réduire les animations : un double toucher ouvre un coffre seul sans le fermer", () => {
    still = true;
    const { run, pass } = open([ESSENCES]);
    twice(() => {
      run().touch();
    });
    expect(run()).toMatchObject({ calm: true, steps: { moment: "open" } });
    run().touch();
    pass(READ - 1);
    run().touch();
    expect(onEnd).not.toHaveBeenCalled();
    pass(1);
    run().touch();
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("une fête posée d'un toucher se lit aussi : le délai part de là", () => {
    const { run, pass } = opened([MYTHIC]);
    twice(() => {
      run().touch();
    });
    expect(run().calm).toBe(true);
    expect(onEnd).not.toHaveBeenCalled();
    pass(READ);
    run().touch();
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("un double toucher sur « Voir le bilan » ne ferme pas le bilan", () => {
    const { run, pass } = opened([ESSENCES, ESSENCES]);
    run().next();
    run().touch();
    pass(READ);
    run().next();
    expect(run().steps.done).toBe(true);
    run().end();
    pass(READ - 1);
    run().end();
    expect(onEnd).not.toHaveBeenCalled();
    pass(1);
    run().end();
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("à la suite, un toucher juste après l'arrivée du bilan ne le ferme pas", () => {
    const { run, pass } = opened([ESSENCES, ESSENCES]);
    run().chain();
    run();
    for (let turn = 0; turn < 200 && !run().steps.done; turn++) pass(100);
    expect(run().steps.done).toBe(true);
    run().end();
    pass(READ - 1);
    run().end();
    expect(onEnd).not.toHaveBeenCalled();
    pass(1);
    run().end();
    expect(onEnd).toHaveBeenCalledTimes(1);
  });
});

describe("le son d'une capsule (G-22, ADR 0166)", () => {
  it("il part à l'ouverture, à 1,1 s pour un Mythique, et jamais si la scène est fermée avant", () => {
    opened([ESSENCES]).pass(0);
    expect(heard).toEqual(["harvest"]);
    const mythic = opened([MYTHIC]);
    mythic.pass(cueMs(MYTHIC) - 1);
    expect(heard).toEqual(["harvest"]);
    mythic.pass(1);
    expect(heard).toEqual(["harvest", "win"]);
    const closed = opened([MYTHIC]);
    closed.pass(cueMs(MYTHIC) - 1);
    closed.close();
    vi.advanceTimersByTime(20_000);
    expect(heard).toEqual(["harvest", "win"]);
  });

  it("un Mythique touché en pleine fête sonne aussitôt, une seule fois", () => {
    const { run, pass } = opened([MYTHIC]);
    pass(200);
    run().touch();
    run();
    expect(heard).toEqual(["win"]);
    pass(20_000);
    expect(heard).toEqual(["win"]);
  });

  it("enchaîné avant 1,1 s, il a sonné une fois", () => {
    for (const how of ["next", "chain"] as const) {
      heard = [];
      const { run, pass, close } = opened([MYTHIC, ESSENCES]);
      pass(200);
      run()[how]();
      run();
      expect(heard).toEqual(["win"]);
      pass(SHAKE);
      pass(0);
      expect(heard).toEqual(["win", "harvest"]);
      close();
    }
  });

  it("laissé à lui-même, il ne sonne qu'une fois jusqu'à la fin de la fête", () => {
    const { pass } = opened([MYTHIC]);
    for (let turn = 0; turn < 100; turn++) pass(100);
    expect(heard).toEqual(["win"]);
  });

  it("changer « réduire les animations » sur une capsule ouverte ne rejoue pas son son", () => {
    const { run, pass } = opened([ESSENCES]);
    pass(0);
    still = true;
    tellStill();
    expect(run().calm).toBe(true);
    pass(20_000);
    expect(heard).toEqual(["harvest"]);
  });
});

describe("le bilan montré se compte (C-17, ADR 0185)", () => {
  it("une fois par ouverture de plusieurs coffres, jamais pour un seul", () => {
    const { run } = opened([ESSENCES, ESSENCES]);
    run().next();
    run().touch();
    run();
    expect(gestures()).not.toContain("heroSummary");
    run().next();
    expect(run().steps.done).toBe(true);
    run();
    expect(gestures().filter((one) => one === "heroSummary")).toHaveLength(1);
    held?.unmount();
    vi.mocked(noteGesture).mockClear();
    opened([ESSENCES]).run().next();
    held?.tree();
    expect(gestures()).not.toContain("heroSummary");
  });
});

describe("une fête passée se compte, où que le joueur touche (C-17)", () => {
  it.each(["next", "chain"] as const)(
    "enchaîner en pleine fête compte la fête passée ; une fois calme, non : %s",
    (how) => {
      const cut = opened([MYTHIC, MYTHIC, ESSENCES]);
      cut.run()[how]();
      expect(gestures().filter((one) => one === "heroPartySkip")).toHaveLength(1);
      cut.close();
      vi.mocked(noteGesture).mockClear();
      const seen = opened([MYTHIC, MYTHIC, ESSENCES]);
      seen.pass(showMs(MYTHIC));
      seen.run()[how]();
      expect(gestures()).not.toContain("heroPartySkip");
    },
  );
});
