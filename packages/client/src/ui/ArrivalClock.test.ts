import type * as React from "react";
import type { ReactElement, ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { noteGesture } from "../game/gestures";
import { Arrival } from "./Arrival";

// L'arrivée appelée comme une fonction : ses crochets ne font rien, on lit l'arbre qu'elle rend.
vi.mock("react", async (original) => ({
  ...(await original<typeof React>()),
  useRef: (first: unknown) => ({ current: first }),
  useState: (first: unknown): [unknown, () => void] => [
    typeof first === "function" ? (first as () => unknown)() : first,
    () => undefined,
  ],
  useEffect: () => undefined,
}));
vi.mock("../game/gestures", () => ({ noteGesture: vi.fn() }));

function descendAt(shownAt: number, leftAt: number): void {
  let now = shownAt;
  const dialog = Arrival({
    lang: "fr",
    suggested: "cobalt",
    onBorn: () => undefined,
    clock: () => now,
    store: { getInvited: () => null },
    community: null,
  }) as ReactElement<{ children: (titleId: string) => ReactElement<{ children: ReactNode[] }> }>;
  const scene = dialog.props.children("titre");
  const film = scene.props.children.find(
    (child): child is ReactElement<{ onDescend: () => void }> =>
      typeof child === "object" && child !== null && "props" in child,
  );
  now = leftAt;
  film?.props.onDescend();
}

describe("le temps du premier écran se lit à l'horloge injectée (F-18, C-17)", () => {
  afterEach(() => {
    vi.mocked(noteGesture).mockClear();
  });

  it("une horloge qu'on avance de 10 s note une allure lente", () => {
    descendAt(1_000_000, 1_010_000);
    expect(vi.mocked(noteGesture).mock.calls).toEqual([["arriveApexSlow"]]);
  });

  it("le début se lit à l'ouverture de l'écran : 2 s plus tard, l'allure est vive", () => {
    descendAt(5_000_000, 5_002_000);
    expect(vi.mocked(noteGesture).mock.calls).toEqual([["arriveApexFast"]]);
  });
});
