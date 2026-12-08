import { describe, expect, it, vi } from "vitest";
import { BANKED, SILENCE, audibleLength, fillBank, playCue, renderer, windowOf } from "./bank";
import type { CueBank, Offline } from "./bank";
import { hiccupsOf } from "./engine";
import type { Kit } from "./voices";

/**
 * Les sons calculés d'avance (ADR 0084). Le Web Audio ne tourne pas sous Node : de faux
 * contextes, les plus petits possible, notent ce qui est créé et joué (règle C-12).
 */
function param() {
  const p = {
    value: 0,
    setValueAtTime: () => p,
    linearRampToValueAtTime: () => p,
    exponentialRampToValueAtTime: () => p,
    setTargetAtTime: () => p,
  };
  return p;
}

function fakeContext(rate = 1000) {
  const made = { oscillators: 0, sources: [] as { buffer: unknown; at: number }[] };
  const node = () => ({ connect: () => undefined, disconnect: () => undefined });
  const ac = {
    sampleRate: rate,
    currentTime: 0,
    destination: node(),
    createGain: () => ({ ...node(), gain: param() }),
    createOscillator: () => {
      made.oscillators += 1;
      return {
        ...node(),
        type: "",
        frequency: param(),
        start: () => undefined,
        stop: () => undefined,
      };
    },
    createBufferSource: () => {
      const source = {
        ...node(),
        buffer: null as unknown,
        start: (at: number) => {
          made.sources.push({ buffer: source.buffer, at });
        },
      };
      return source;
    },
  };
  return { ac, made };
}

function kitOn(ac: unknown): Kit {
  return {
    ac: ac as BaseAudioContext,
    rnd: () => 0.5,
    noise: {} as AudioBuffer,
    strings: new Map(),
  };
}

const tone = (length: number) => ({ length }) as unknown as AudioBuffer;

describe("la longueur utile d'un son", () => {
  it("coupe le silence de la fin, en gardant 10 ms", () => {
    const samples = new Float32Array(1000);
    samples[100] = 0.5;
    samples[400] = SILENCE * 2;
    samples[700] = SILENCE / 2;
    expect(audibleLength(samples, 1000)).toBe(411);
  });

  it("ne dépasse jamais le son, et un silence complet garde un échantillon", () => {
    const loud = new Float32Array(50).fill(0.3);
    expect(audibleLength(loud, 1000)).toBe(50);
    expect(audibleLength(new Float32Array(50), 1000)).toBe(1);
  });

  it("laisse 4 s à chaque son, 7 s aux cloches de la saison", () => {
    expect(windowOf("buildDone")).toBe(4);
    expect(windowOf("season")).toBe(7);
  });

  it("calcule les fins de chantier et les troupes prêtes, pas les gestes", () => {
    expect(BANKED).toContain("buildDone");
    expect(BANKED).toContain("ready");
    expect(BANKED).not.toContain("click");
    expect(BANKED).not.toContain("harvest");
  });
});

describe("le calcul d'un son", () => {
  it("rend le son hors du temps réel, à la fréquence du jeu, puis coupe sa fin", async () => {
    const { ac, made } = fakeContext(1000);
    const rendered = new Float32Array(4000);
    rendered[1999] = 0.2;
    const copied: { length: number; into: number }[] = [];
    const opened: number[][] = [];
    const offline: Offline = {
      open: (length, rate) => {
        opened.push([length, rate]);
        return {
          ...ac,
          startRendering: () => Promise.resolve({ getChannelData: () => rendered }),
        } as unknown as OfflineAudioContext;
      },
      buffer: (length) =>
        ({
          length,
          copyToChannel: (data: Float32Array, channel: number) => {
            copied.push({ length: data.length, into: channel });
          },
        }) as unknown as AudioBuffer,
    };
    const buffer = await renderer(kitOn({ sampleRate: 1000 }), offline)("buildDone");
    expect(opened).toEqual([[4000, 1000]]);
    expect(made.oscillators).toBeGreaterThan(10);
    expect(buffer.length).toBe(2010);
    expect(copied).toEqual([{ length: 2010, into: 0 }]);
  });
});

describe("la réserve des sons", () => {
  it("se remplit un son après l'autre, dans l'ordre", async () => {
    const asked: string[] = [];
    const bank = fillBank((cue) => {
      asked.push(cue);
      return Promise.resolve(tone(asked.length));
    }, vi.fn());
    await vi.waitFor(() => {
      expect(asked).toHaveLength(BANKED.length);
    });
    expect(asked).toEqual([...BANKED]);
    expect(bank.get("buildDone")?.length).toBe(1);
    expect(bank.get("click")).toBeUndefined();
  });

  it("une panne est notée et arrête le calcul ; le reste sera fabriqué en direct", async () => {
    const failed = vi.fn();
    const bank = fillBank(
      (cue) => (cue === "ready" ? Promise.reject(new Error("refusé")) : Promise.resolve(tone(9))),
      failed,
    );
    await vi.waitFor(() => {
      expect(failed).toHaveBeenCalledTimes(1);
    });
    expect(bank.get("buildDone")).toBeDefined();
    expect(bank.get("ready")).toBeUndefined();
    expect(bank.get("win")).toBeUndefined();
  });
});

describe("jouer un son", () => {
  it("prêt : une seule lecture du son calculé, aucune voix fabriquée", () => {
    const { ac, made } = fakeContext();
    const ready = tone(5);
    const bank: CueBank = { get: (cue) => (cue === "buildDone" ? ready : undefined) };
    playCue(kitOn(ac), bank, "buildDone", 2, ac.destination as unknown as AudioNode);
    expect(made.sources).toEqual([{ buffer: ready, at: 2 }]);
    expect(made.oscillators).toBe(0);
  });

  it("pas encore prêt : le son est fabriqué en direct, comme avant", () => {
    const { ac, made } = fakeContext();
    playCue(kitOn(ac), null, "buildDone", 2, ac.destination as unknown as AudioNode);
    expect(made.sources).toEqual([]);
    expect(made.oscillators).toBeGreaterThan(10);
  });
});

describe("les coupures de la carte son", () => {
  it("lit ce que dit le navigateur, et rien s'il ne dit rien", () => {
    expect(hiccupsOf({ playbackStats: { underrunEvents: 3 } })).toBe(3);
    expect(hiccupsOf({ playbackStats: {} })).toBeNull();
    expect(hiccupsOf({})).toBeNull();
  });
});
