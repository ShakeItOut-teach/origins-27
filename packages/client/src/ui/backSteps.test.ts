import type * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { startBackKey } from "../game/backKey";
import { phone } from "../game/backKey.fixture";
import { mountLive } from "../game/liveHooks.fixture";
import { useBackTrail } from "../game/useBackKey";
import { usePlace } from "../game/usePlace";
import { BackLink } from "./BackLink";
import { BackNote } from "./BackNote";
import { EndFriendship } from "./EndFriendship";
import { walk } from "./heldHooks.fixture";
import { NameChoice } from "./NamesPanel";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

interface Shown {
  readonly "data-testid"?: string;
  readonly onClick?: () => void;
}

const shownIn = (tree: unknown): readonly Shown[] => walk(tree).map(({ props }) => props as Shown);

const press = (tree: unknown, id: string): void => {
  const found = shownIn(tree).find((one) => one["data-testid"] === id);
  if (found === undefined) throw new Error(`introuvable : ${id}`);
  found.onClick?.();
};
const shows = (tree: unknown, id: string): boolean =>
  shownIn(tree).some((one) => one["data-testid"] === id);

let device = phone();
beforeEach(() => {
  device = phone([], true, startBackKey);
  device.touch();
});

describe("le retour, écran par écran (ADR 0269)", () => {
  it("devant « Ne plus être amis ? », il vaut « Annuler », jamais « Oui »", () => {
    const [onEnd, onEnded] = [vi.fn(() => Promise.resolve(true)), vi.fn()];
    const live = mountLive(EndFriendship, { lang: "fr", name: "Velox", onEnd, onEnded });
    press(live.tree(), "friend-end");
    expect(shows(live.tree(), "friend-end")).toBe(false);
    device.back();
    expect(shows(live.tree(), "friend-end")).toBe(true);
    expect([onEnd.mock.calls.length, onEnded.mock.calls.length]).toEqual([0, 0]);
  });

  it("devant « Retirer ce nom ? », il revient en arrière sans rien envoyer", () => {
    const [onKeep, onWithdraw] = [vi.fn(), vi.fn()];
    const base = { name: "Velox", lang: "fr", isBusy: false, isSending: false } as const;
    const live = mountLive(NameChoice, { ...base, onKeep, onWithdraw });
    press(live.tree(), "names-withdraw");
    expect(shows(live.tree(), "names-question")).toBe(true);
    device.back();
    expect(shows(live.tree(), "names-question")).toBe(false);
    expect([onKeep.mock.calls.length, onWithdraw.mock.calls.length]).toEqual([0, 0]);
  });

  it("un lien « Retour » suffit : le geste fait ce qu'il fait", () => {
    const onBack = vi.fn();
    const live = mountLive(BackLink, { lang: "fr", testId: "retour", onBack });
    device.back();
    expect(onBack).toHaveBeenCalledOnce();
    live.unmount();
    device.touch();
    device.back();
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("les onglets d'une fiche se remontent un à un, puis plus rien", () => {
    const show = vi.fn();
    const live = mountLive(
      ({ at }: { at: string }) => {
        useBackTrail(at, show);
        return null;
      },
      { at: "profil" },
    );
    live.set({ at: "amis" });
    live.set({ at: "réglages" });
    device.back();
    expect(show).toHaveBeenLastCalledWith("amis");
    live.set({ at: "amis" });
    device.back();
    expect(show).toHaveBeenLastCalledWith("profil");
    live.set({ at: "profil" });
    device.touch();
    device.back();
    expect(show).toHaveBeenCalledTimes(2);
    expect(device.key.isLast()).toBe(true);
  });

  it("une rubrique revient à la précédente, un onglet à la Cellule, la Cellule prévient", () => {
    let go: ReturnType<typeof usePlace>[1] = () => undefined;
    const live = mountLive(() => {
      const [here, move] = usePlace({ tier: 12, inAlliance: true });
      go = move;
      return `${here.tab} ${String(here.rubric)}`;
    }, {});
    const start = live.tree();
    go("map", "chart");
    live.tree();
    device.touch();
    go("alliance", "news");
    live.tree();
    device.touch();
    go("alliance", "chat");
    expect(live.tree()).toBe("alliance chat");
    device.back();
    expect(live.tree()).toBe("alliance news");
    device.back();
    expect(live.tree()).toBe(start);
    expect(device.key.isLast()).toBe(false);
    device.back();
    expect(device.key.isLast()).toBe(true);
  });

  it("la phrase se dit dans les deux langues, et se tait le reste du temps", () => {
    const words = (lang: "fr" | "en", isLast: boolean): string =>
      renderToStaticMarkup(
        createElement(BackNote, {
          language: { lang: () => lang, subscribe: () => () => undefined },
          backKey: { isLast: () => isLast, subscribe: () => () => undefined },
        }),
      );
    expect(words("fr", true)).toContain("Encore un retour pour quitter le jeu.");
    expect(words("en", true)).toContain("Go back once more to leave the game.");
    expect(words("fr", false)).toBe('<div role="status"></div>');
  });
});
