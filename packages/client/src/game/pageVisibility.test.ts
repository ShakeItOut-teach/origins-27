import { describe, expect, it } from "vitest";
import { followVisibility } from "./pageVisibility";

/**
 * Sur un téléphone, on revient souvent dans le jeu sans recharger la page : la page cachée dit
 * que le joueur part, la page revenue redemande ce qui s'est passé.
 */
function fakePage() {
  const listeners = new Set<() => void>();
  return {
    hidden: false,
    addEventListener(_type: "visibilitychange", listener: () => void) {
      listeners.add(listener);
    },
    removeEventListener(_type: "visibilitychange", listener: () => void) {
      listeners.delete(listener);
    },
    flip(hidden: boolean) {
      this.hidden = hidden;
      for (const listener of listeners) listener();
    },
    listening: () => listeners.size,
  };
}

describe("la page cachée, puis revenue", () => {
  it("cachée : le joueur part ; revenue : il est de retour", () => {
    const page = fakePage();
    const calls: string[] = [];
    const stop = followVisibility(page, {
      leave: () => calls.push("leave"),
      back: () => calls.push("back"),
    });
    page.flip(true);
    page.flip(false);
    expect(calls).toEqual(["leave", "back"]);
    stop();
    expect(page.listening()).toBe(0);
  });
});
