import { describe, expect, it, vi } from "vitest";
import { askCue, onCueAsked } from "./soundAsk";

describe("un écran demande un son, sans connaître le moteur du son", () => {
  it("celui qui écoute le reçoit, jusqu'à ce qu'il arrête", () => {
    const heard = vi.fn();
    const stop = onCueAsked(heard);
    askCue("win");
    stop();
    askCue("reward");
    expect(heard.mock.calls).toEqual([["win"]]);
  });
});
