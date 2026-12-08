import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BANKED } from "./bank";
import { createSoundEngine } from "./engine";

/**
 * Le moteur du son et ses sons calculés d'avance (ADR 0084). Le Web Audio ne tourne pas sous
 * Node : de faux contextes, les plus petits possible, notent les voix fabriquées, les lectures
 * et les calculs hors du temps réel (règle C-12).
 */
const RATE = 100;

function param() {
  const p = {
    value: 0,
    setValueAtTime: () => p,
    linearRampToValueAtTime: () => p,
    exponentialRampToValueAtTime: () => p,
    setTargetAtTime: () => p,
    cancelScheduledValues: () => p,
  };
  return p;
}

interface Made {
  oscillators: number;
  sources: number;
  renders: number;
}

function buffer(channels: number, length: number) {
  const data = Array.from({ length: channels }, () => new Float32Array(length));
  return {
    length,
    sampleRate: RATE,
    getChannelData: (channel: number) => data[channel] ?? new Float32Array(length),
    copyToChannel: () => undefined,
  };
}

/** Ce que les voix, la musique et le moteur demandent à un contexte. */
function contextParts(made: Made, live: boolean) {
  const node = () => ({ connect: () => undefined, disconnect: () => undefined });
  return {
    sampleRate: RATE,
    currentTime: 0,
    state: "running",
    destination: node(),
    createGain: () => ({ ...node(), gain: param() }),
    createBiquadFilter: () => ({ ...node(), type: "", frequency: param(), Q: param() }),
    createStereoPanner: () => ({ ...node(), pan: param() }),
    createConvolver: () => ({ ...node(), buffer: null }),
    createDynamicsCompressor: () => ({ ...node(), threshold: param(), ratio: param() }),
    createBuffer: (channels: number, length: number) => buffer(channels, length),
    createOscillator: () => {
      if (live) made.oscillators += 1;
      return {
        ...node(),
        type: "",
        frequency: param(),
        detune: param(),
        start: () => undefined,
        stop: () => undefined,
      };
    },
    createBufferSource: () => ({
      ...node(),
      buffer: null,
      playbackRate: param(),
      addEventListener: () => undefined,
      start: () => {
        if (live) made.sources += 1;
      },
      stop: () => undefined,
    }),
  };
}

let made: Made = { oscillators: 0, sources: 0, renders: 0 };

beforeEach(() => {
  made = { oscillators: 0, sources: 0, renders: 0 };
  const live = made;
  // Appelée avec `new`, une fonction qui rend un objet donne cet objet.
  vi.stubGlobal("AudioContext", function liveContext() {
    return {
      ...contextParts(live, true),
      suspend: () => Promise.resolve(),
      resume: () => Promise.resolve(),
      close: () => Promise.resolve(),
    };
  });
  vi.stubGlobal("OfflineAudioContext", function offlineContext(_channels: number, length: number) {
    return {
      ...contextParts(live, false),
      startRendering: () => {
        live.renders += 1;
        const rendered = buffer(1, length);
        rendered.getChannelData(0)[5] = 0.1;
        return Promise.resolve(rendered);
      },
    };
  });
  vi.stubGlobal("AudioBuffer", function audioBuffer(options: { length: number }) {
    return buffer(1, options.length);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Laisse finir les calculs déjà lancés, sans horloge : leurs promesses sont toutes tenues. */
async function settle(): Promise<void> {
  for (let i = 0; i < 200; i++) await Promise.resolve();
}

function engine() {
  const made = createSoundEngine(7);
  if (made === null) throw new Error("le moteur aurait dû naître");
  return made;
}

describe("les sons calculés d'avance, dans le moteur (ADR 0084)", () => {
  it("rien n'est calculé tant que le son est coupé ou les effets à 0", async () => {
    const sound = engine();
    sound.apply({ on: false, music: 0, effects: 0.6 });
    sound.apply({ on: true, music: 0, effects: 0 });
    await settle();
    expect(made.renders).toBe(0);
  });

  it("la réserve n'est remplie qu'une fois, même réglée plusieurs fois", async () => {
    const sound = engine();
    sound.apply({ on: true, music: 0, effects: 0.6 });
    sound.apply({ on: true, music: 0, effects: 0.8 });
    sound.apply({ on: true, music: 0, effects: 0.4 });
    await settle();
    expect(made.renders).toBe(BANKED.length);
  });

  it("la réserve prête, une fin de chantier n'est qu'une lecture, sans aucune voix", async () => {
    const sound = engine();
    sound.apply({ on: true, music: 0, effects: 0.6 });
    await settle();
    const before = { ...made };
    sound.play("buildDone");
    expect(made.sources - before.sources).toBe(1);
    expect(made.oscillators - before.oscillators).toBe(0);
  });

  it("avant que la réserve soit prête, le son est fabriqué en direct", () => {
    const sound = engine();
    sound.apply({ on: true, music: 0, effects: 0.6 });
    const before = { ...made };
    sound.play("buildDone");
    expect(made.sources - before.sources).toBe(0);
    expect(made.oscillators - before.oscillators).toBeGreaterThan(10);
  });
});
