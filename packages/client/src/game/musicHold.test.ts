import { describe, expect, it, vi } from "vitest";
import { holdMusic, musicHeld, onMusicHold } from "./musicHold";

describe("la musique du jeu retenue", () => {
  it("retenue tant qu'un écran la retient ; rendre deux fois ne rend pas celle d'un autre", () => {
    const heard = vi.fn();
    const stop = onMusicHold(heard);
    const first = holdMusic();
    const second = holdMusic();
    first();
    first();
    expect(musicHeld()).toBe(true);
    second();
    expect(musicHeld()).toBe(false);
    expect(heard).toHaveBeenCalledTimes(4);
    stop();
    holdMusic()();
    expect(heard).toHaveBeenCalledTimes(4);
  });
});
