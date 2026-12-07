import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { takeCrashes } from "../game/crash";
import { PASSAGES, createMusic } from "./music";
import type { LoadTrack } from "./music";
import type { Kit } from "./voices";

/**
 * La musique qui joue (ADR 0076). Le Web Audio ne tourne pas sous Node : un faux contexte, le
 * plus petit possible, note seulement les tours du morceau qui partent et qui s'arrêtent (C-12).
 */
function param() {
  const p = {
    value: 0,
    setValueAtTime: () => p,
    linearRampToValueAtTime: () => p,
    exponentialRampToValueAtTime: () => p,
    setTargetAtTime: (value: number) => {
      p.value = value;
      return p;
    },
  };
  return p;
}

function fakeContext() {
  const laps: { from: number; rate: number; stoppedEarly: boolean }[] = [];
  const node = () => ({ connect: () => undefined, disconnect: () => undefined });
  const ac = {
    currentTime: 0,
    createGain: () => ({ ...node(), gain: param() }),
    createBiquadFilter: () => ({ ...node(), type: "", frequency: param(), Q: param() }),
    createStereoPanner: () => ({ ...node(), pan: param() }),
    createOscillator: () => ({
      ...node(),
      type: "",
      frequency: param(),
      start: () => undefined,
      stop: () => undefined,
    }),
    createBufferSource: () => {
      const lap = { from: -1, rate: 0, stoppedEarly: false };
      const source = {
        ...node(),
        buffer: null,
        playbackRate: param(),
        addEventListener: () => undefined,
        start: (_at: number, from: number) => {
          lap.from = from;
          lap.rate = source.playbackRate.value;
          laps.push(lap);
        },
        stop: (at: number) => {
          // Le tour s'arrête avant sa fin prévue : sa boucle a été remplacée ou arrêtée.
          if (at < 60) lap.stoppedEarly = true;
        },
      };
      return source;
    },
  };
  return { ac, laps };
}

const TRACK = {
  sampleRate: 100,
  getChannelData: () => new Float32Array(100 * 200).fill(0.05),
} as unknown as AudioBuffer;

function setUp(load: LoadTrack) {
  const { ac, laps } = fakeContext();
  const kit: Kit = {
    ac: ac as unknown as BaseAudioContext,
    // Jamais de sonar ni de gouttes : seuls les tours du morceau sont notés.
    rnd: () => 0.99,
    noise: TRACK,
    strings: new Map(),
  };
  const music = createMusic(kit, ac.createGain() as unknown as AudioNode, load);
  return { music, laps };
}

beforeEach(() => {
  vi.useFakeTimers();
  takeCrashes();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("la musique qui joue (ADR 0076)", () => {
  it("le morceau n'est demandé qu'au départ de la musique, et une seule fois", async () => {
    const load = vi.fn(() => Promise.resolve(TRACK));
    const { music } = setUp(load);
    expect(load).not.toHaveBeenCalled();
    music.start();
    music.stop();
    music.start();
    await vi.advanceTimersByTimeAsync(1000);
    music.stop();
    music.start();
    expect(load).toHaveBeenCalledTimes(1);
    music.stop();
  });

  it("une panne est notée, et le morceau est redemandé au départ suivant", async () => {
    const load = vi.fn(() => Promise.reject(new Error("réseau coupé")));
    const { music, laps } = setUp(load);
    music.start();
    await vi.advanceTimersByTimeAsync(1000);
    expect(takeCrashes()).toEqual(["musique_absente"]);
    expect(laps).toEqual([]);
    music.stop();
    music.start();
    expect(load).toHaveBeenCalledTimes(2);
    music.stop();
  });

  it("la montée joue au calme ; la menace la remplace par la partie tendue", async () => {
    const { music, laps } = setUp(() => Promise.resolve(TRACK));
    music.start();
    await vi.advanceTimersByTimeAsync(300);
    expect(laps.map((lap) => lap.from)).toEqual([PASSAGES.rise.from]);
    music.setScene({ day: 27, moment: "danger" });
    await vi.advanceTimersByTimeAsync(300);
    expect(laps.map((lap) => lap.from)).toEqual([PASSAGES.rise.from, PASSAGES.tense.from]);
    expect(laps[0]?.stoppedEarly).toBe(true);
    expect(laps[1]?.rate).toBeGreaterThan(1);
    music.stop();
    expect(laps[1]?.stoppedEarly).toBe(true);
  });

  it("le même passage continue quand seul le moment change (calme puis carte)", async () => {
    const { music, laps } = setUp(() => Promise.resolve(TRACK));
    music.start();
    await vi.advanceTimersByTimeAsync(300);
    music.setScene({ day: 1, moment: "map" });
    await vi.advanceTimersByTimeAsync(300);
    expect(laps).toHaveLength(1);
    expect(laps[0]?.stoppedEarly).toBe(false);
    music.stop();
  });
});
